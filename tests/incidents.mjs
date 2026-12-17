import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
process.env.TEST_DB = "1";
let { app } = await import("../backend/api.ts");
let { db } = await import("../backend/db.ts");
let token = (
  await request(app)
    .post("/api/v1/login")
    .send({ email: "admin@atlas1.test", password: "LocalSphere!26" })
).body.token;
let send = (path, body) =>
  request(app)
    .post("/api/v1/" + path)
    .set("Authorization", "Bearer " + token)
    .send(body)
    .expect(200);
test("assignment correction via rule owner", async () => {
  let rule = (
    await send("items", {
      kind: "Rules",
      stage: "Leads",
      note: "Assign",
      owner: 6,
      name: "Routing",
    })
  ).body;
  let lead = async (name) =>
    (await send("items", { kind: "Leads", name })).body;
  let before = await lead("Before");
  await request(app)
    .put("/api/v1/items/" + rule.id)
    .set("Authorization", "Bearer " + token)
    .send({ ...rule, owner: 3 })
    .expect(200);
  let after = await lead("After");
  console.log({ before, after });
  assert.equal(before.owner, 6);
  assert.equal(after.owner, 3);
});
test("reporting query count", async () => {
  let query = async (sql, args = []) => (await db.query(sql, args)).rows;
  let contacts = await query(
    "select id from item where tenant=1 and kind='Contacts'",
  );
  let start = performance.now(),
    links = [];
  for (let c of contacts)
    links.push(
      ...(await query("select * from link where tenant=1 and a=$1", [c.id])),
    );
  let mid = performance.now(),
    bulk = await query(
      "select * from link where tenant=1 and a in (select id from item where tenant=1 and kind='Contacts')",
    );
  console.log({
    sequentialQueries: contacts.length + 1,
    loopMs: mid - start,
    bulkQueries: 1,
    bulkMs: performance.now() - mid,
  });
  assert.deepEqual(links, bulk);
});
test("forecast excludes lost revenue", async () => {
  let deals = (
    await db.query(
      "select stage,amount::float as amount,10 as days from item where kind='Opportunities'",
    )
  ).rows;
  let gross = deals.reduce((s, d) => s + d.amount, 0);
  let r = await fetch("http://127.0.0.1:8100/forecast", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(deals),
  });
  let result = await r.json();
  console.log({ gross, result });
  assert.equal(result.stages.find((s) => s.name === "Lost").probability, 0);
  assert.ok(result.projection < gross);
  await db.close();
});
