import { execFileSync } from "node:child_process";
import { setTimeout as pause } from "node:timers/promises";
import assert from "node:assert/strict";
const compose = (...args) =>
  execFileSync(
    "docker",
    [
      "compose",
      "-p",
      "clientsphere-proof",
      "-f",
      "docker-compose.yml",
      "-f",
      "compose.proof.yml",
      ...args,
    ],
    { encoding: "utf8", timeout: 90000 },
  );
const root = "http://127.0.0.1:33206/api/v1/";
let token = "";
async function request(path, body, status = 200) {
  const response = await fetch(root + path, {
    method: body ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45000),
  });
  console.log(new Date().toISOString(), path, response.status);
  assert.equal(response.status, status);
  return response.json();
}
function healthy() {
  const services = compose("ps", "--format", "{{.Service}} {{.Health}}")
    .trim()
    .split(/\r?\n/);
  console.log(services);
  assert.equal(services.length, 6);
  assert.ok(services.every((s) => s.endsWith(" healthy")));
}
healthy();
assert.ok(
  (await (await fetch("http://127.0.0.1:33206")).text()).includes(
    "Welcome back",
  ),
);
token = (
  await request("login", {
    email: "admin@atlas1.test",
    password: "LocalSphere!26",
  })
).token;
try {
  const name = "Recovery " + Date.now();
  await request("items", {
    kind: "Rules",
    name,
    stage: "Calls",
    note: "Tasks:0",
  });
  compose("stop", "worker");
  let id;
  try {
    id = (await request("items", { kind: "Calls", name })).id;
    const data = await request("workspace");
    assert.ok(data.jobs.some((j) => j.source === id && j.status === "Pending"));
    console.log("Queued during worker outage", id);
  } finally {
    compose("start", "worker");
  }
  const count = async () =>
    (await request("workspace")).items.filter(
      (i) => i.kind === "Tasks" && i.name === name,
    ).length;
  for (let i = 0; i < 25 && !(await count()); i++) await pause(1000);
  assert.equal(await count(), 1);
  compose("stop", "intelligence");
  try {
    await request("health", undefined, 503);
  } finally {
    compose("start", "intelligence");
  }
  compose("restart", "api");
  compose(
    "up",
    "-d",
    "--no-build",
    "--pull",
    "never",
    "--wait",
    "--wait-timeout",
    "90",
  );
  await request("health");
  assert.equal(await count(), 1);
  healthy();
  console.log(
    "PASS authenticated session survived API restart, recovered intelligence, one task after worker recovery",
  );
} finally {
  await request("logout", {});
}
