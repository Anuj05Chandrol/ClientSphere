import request from "supertest";
import assert from "node:assert/strict";
import { test, after } from "node:test";
process.env.TEST_DB = "1";
const { app } = await import("../backend/api.ts");
const { db, rows } = await import("../backend/db.ts");
after(() => db.close());
const send = (path, body, token = "") =>
  request(app)
    .post("/api/v1/" + path)
    .set("Authorization", "Bearer " + token)
    .send(body);
const login = async (who) =>
  (
    await send("login", {
      email: who + "@atlas1.test",
      password: "LocalSphere!26",
    }).expect(200)
  ).body.token;
let admin = await login("admin"),
  sales = await login("sales");
const state = async (token = admin) =>
  (
    await request(app)
      .get("/api/v1/workspace")
      .set("Authorization", "Bearer " + token)
      .expect(200)
  ).body;
const post = (path, body) => send(path, body, admin);
test("role change revokes session and updates membership atomically", async () => {
  let change = { action: "member", id: 3, role: "sales", team: "North" };
  await send("settings", change, sales).expect(403);
  await post("settings", { ...change, id: 9 }).expect(404);
  await post("settings", change).expect(200);
  assert.equal(
    (await rows("select team from membership where uid=3"))[0].team,
    "North",
  );
  await request(app)
    .get("/api/v1/workspace")
    .set("Authorization", "Bearer " + sales)
    .expect(401);
  await post("settings", { ...change, team: "East" }).expect(200);
  sales = await login("sales");
});
test("sensitive reads audited and masking configurable", async () => {
  assert.ok((await state()).audit.some((a) => a.event.includes("sensitive")));
  await post("settings", {
    action: "policy",
    role: "sales",
    hide: true,
  }).expect(200);
  assert.ok((await state(sales)).items.every((i) => !i.email));
  await post("settings", {
    action: "policy",
    role: "sales",
    hide: false,
  }).expect(200);
});
test("idempotent create, custom attributes and linked call", async () => {
  const data = {
    kind: "Contacts",
    name: "Rae",
    custom: { label: "Region", value: "North" },
  };
  let create = (x) => post("items", x).set("Idempotency-Key", "contact1");
  let { body: r } = await create(data).expect(200);
  assert.equal((await create(data)).body.id, r.id);
  await create({ ...data, name: "Changed" }).expect(409);
  await post("items", { name: "Discuss", kind: "Calls", parent: r.id }).expect(
    200,
  );
  let s = await state();
  assert.ok(s.activity.some((a) => a.parent === r.id));
  assert.ok(s.attributes.some((a) => a.id === r.id && a.value === "North"));
});
test("database rejects wrong stage or pipeline target", async () => {
  await assert.rejects(
    db.query("update item set stage='Unknown' where id=186"),
  );
  await post("items", {
    name: "Test",
    kind: "Opportunities",
    stage: "Won",
    pipeline: 27,
  }).expect(409);
});
test("stored scoring, phone duplicate, history review and priority", async () => {
  await post("settings", { action: "score", points: 40 }).expect(200);
  let report = (
    await post("import", {
      content:
        "name,email,phone\nJ,j@test.test,5550101234\nK,k@test.test,5550101234",
    }).expect(200)
  ).body;
  assert.equal(report[1].state, "Duplicate");
  let s = await state();
  assert.equal(s.priority[0].score, 90);
  await post("settings", { action: "resolve", id: s.history[0].id }).expect(
    200,
  );
  assert.ok((await state()).history[0].resolved);
});
test("database enforces edge types even without service checks", async () => {
  await assert.rejects(db.query("insert into link values(1,27,28)"));
  await assert.rejects(db.query("insert into collaborator values(1,27,3)"));
  await assert.rejects(
    db.query("update item set kind='Companies' where id=27"),
  );
});
test("repeated failed logins are throttled", async () => {
  for (let i = 0; i < 11; i++)
    await send("login", {
      email: "absent@example.test",
      password: "long-enough",
    }).expect(i === 10 ? 429 : 401);
});
test("unavailable intelligence yields controlled 503", async () => {
  process.env.INTELLIGENCE = "http://127.0.0.1:1/";
  try {
    await request(app).get("/api/v1/health").expect(503);
  } finally {
    delete process.env.INTELLIGENCE;
  }
});
