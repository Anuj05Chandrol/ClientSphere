import request from "supertest";
import assert from "node:assert/strict";
import { test, after } from "node:test";
process.env.TEST_DB = "1";
process.env.WEBHOOK_KEY = "test-only";
import { createHmac } from "node:crypto";
const { app } = await import("../backend/api.ts");
const { db } = await import("../backend/db.ts");
after(() => db.close());
const call = (method, path, token = "", body = {}) =>
  request(app)
    [method]("/api/v1/" + path)
    .set("Authorization", "Bearer " + token)
    .send(body);
async function login(role, org = 1) {
  return (
    await call("post", "login", "", {
      email: role + "@atlas" + org + ".test",
      password: "LocalSphere!26",
    }).expect(200)
  ).body.token;
}
let admin = await login("admin"),
  sales = await login("sales"),
  other = await login("admin", 2);
const state = async (token) =>
  (await call("get", "workspace", token).expect(200)).body;
test("authentication and rotation", async () => {
  await call("get", "workspace").expect(401);
  let token = await login("support");
  let r = await call("post", "refresh", token).expect(200);
  await call("get", "workspace", token).expect(401);
  await call("post", "logout", r.body.token).expect(200);
  await call("get", "workspace", r.body.token).expect(401);
});
test("tenant and role boundaries", async () => {
  assert.equal((await state(other)).items.length, 0);
  await call("delete", "items/27", other, { version: 1 }).expect(404);
  await call("post", "items", sales, { kind: "Rules", name: "blocked" }).expect(
    403,
  );
  assert.ok(!(await state(sales)).items.some((i) => i.id === 1));
  assert.ok((await state(sales)).items.some((i) => i.id === 186));
  assert.ok((await state(await login("support"))).items.every((i) => !i.email));
});
test("relationship integrity and duplicate contact", async () => {
  let contact = (await state(admin)).items.find((i) => i.id === 27);
  await call("post", "items", admin, contact).expect(409);
  await call("post", "relationships", admin, {
    a: 27,
    b: 28,
    share: false,
    remove: false,
  }).expect(422);
  assert.equal((await state(admin)).links.length, 2);
});
test("pipeline validation and stale writes", async () => {
  let deal = (await state(admin)).items.find((i) => i.id === 186);
  await call("put", "items/186", admin, { ...deal, stage: "invalid" }).expect(
    422,
  );
  let results = await Promise.all(
    ["Proposal", "Won"].map((stage) =>
      call("put", "items/186", admin, { ...deal, stage }),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
});
test("import replay creates only one follow-up", async () => {
  let before = (await state(admin)).items.length;
  await call("post", "import", admin, { content: "" }).expect(422);
  for (let i = 0; i < 2; i++)
    await call("post", "import", admin, {
      content: "name,email\nA,a@example.test",
    }).expect(200);
  assert.equal((await state(admin)).items.length, before + 2);
});
test("signed event requires consent and is idempotent", async () => {
  let body = { event: "test-1", kind: "Calls", name: "Sandbox call" };
  const send = () =>
    call("post", "events", admin, body).set(
      "X-Signature",
      createHmac("sha256", "test-only")
        .update(JSON.stringify(body))
        .digest("hex"),
    );
  await send().expect(403);
  await call("post", "consent", admin, { enabled: true }).expect(200);
  await call("post", "events", admin, body).expect(403);
  await send().expect(200);
  assert.equal((await send()).body.duplicate, true);
});
test("failed action capped at three attempts then recovered once", async () => {
  const { processJobs } = await import("../backend/jobs.ts");
  await call("post", "items", admin, {
    kind: "Rules",
    name: "Check",
    stage: "Calls",
    note: "Tasks:1",
  }).expect(200);
  await call("post", "items", admin, { kind: "Calls", name: "Inbound" }).expect(
    200,
  );
  await db.exec("update job set action='ProviderOffline'");
  for (let i = 0; i < 3; i++) {
    await db.exec("update job set due=now()");
    await processJobs();
  }
  let [job] = (await state(admin)).jobs;
  console.log(job);
  assert.equal(job.status, "Failed");
  await call("post", "retry", admin, { id: job.id, action: "Tasks" }).expect(
    200,
  );
  await processJobs();
  await processJobs();
  let result = await state(admin);
  assert.equal(result.jobs[0].status, "Complete");
  assert.equal(
    result.items.filter((i) => i.kind === "Tasks" && i.name === "Check").length,
    1,
  );
});
