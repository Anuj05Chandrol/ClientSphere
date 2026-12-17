import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import assert from "node:assert/strict";
import { Queue, Worker } from "bullmq";
const docker = (...args) =>
  execFileSync("docker", args, { encoding: "utf8", timeout: 30000 }).trim();
let ids = [],
  worker,
  queue,
  db;
async function container(image, port, mount, args, probe) {
  const id = docker(
    "run",
    "--pull=never",
    "--rm",
    "-d",
    "--log-driver",
    "none",
    "--tmpfs",
    mount,
    "-p",
    "127.0.0.1::" + port,
    ...args,
    image,
  );
  ids.push(id);
  for (let i = 0; i < 30; i++) {
    await pause(500);
    try {
      let result = docker("exec", id, ...probe);
      console.log(image, result);
      return +docker("port", id, String(port)).split(":").pop();
    } catch {}
  }
  throw Error("Startup failed");
}
try {
  const password = randomBytes(20).toString("hex");
  let port = await container(
    "postgres:16-alpine",
    5432,
    "/var/lib/postgresql/data",
    ["-e", "POSTGRES_PASSWORD=" + password],
    ["pg_isready", "-h", "127.0.0.1", "-U", "postgres"],
  );
  let connection = {
    host: "127.0.0.1",
    port: await container(
      "redis:7-alpine",
      6379,
      "/data",
      [],
      ["redis-cli", "ping"],
    ),
  };
  process.env.DATABASE_URL =
    "postgres://postgres:" + password + "@127.0.0.1:" + port + "/postgres";
  const mod = await import("../backend/db.ts");
  db = mod.db;
  const { processJobs } = await import("../backend/jobs.ts");
  console.log(
    "migration",
    await mod.rows("select * from migrations"),
    "seed",
    await mod.rows("select count(*) from item"),
  );
  await db.query(
    "insert into job(tenant,source,rule,owner,action,title,due) values(1,27,243,3,'Tasks','Container check',now())",
  );
  queue = new Queue("actions", { connection });
  worker = new Worker("actions", processJobs, { connection });
  await queue.upsertJobScheduler("tick", { every: 1000 });
  await pause(3500);
  let count = await mod.rows(
    "select count(*) from item where name='Container check'",
  );
  console.log(
    "BullMQ completions",
    await queue.getCompletedCount(),
    "task records",
    count,
  );
  assert.equal(+count[0].count, 1);
  assert.ok((await queue.getCompletedCount()) >= 2);
  console.log("PASS");
} finally {
  await Promise.allSettled([worker?.close(), queue?.close(), db?.close()]);
  for (let id of ids) docker("stop", "-t", "2", id);
}
