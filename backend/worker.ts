import { writeFileSync } from "node:fs";
import { Queue, Worker } from "bullmq";
import { processJobs } from "./jobs";
import { db } from "./db";
const connection = { host: "redis", port: 6379 };
let queue = new Queue("actions", { connection });
let worker = new Worker("actions", processJobs, { connection });
worker.on("completed", () => writeFileSync("/tmp/worker-ready", "ok"));
await queue.upsertJobScheduler("tick", { every: 2000 });
process.on("SIGTERM", async () => {
  await worker.close();
  await queue.close();
  await db.close();
});
