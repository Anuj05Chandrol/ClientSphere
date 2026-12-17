import assert from "node:assert/strict";
import { after, test } from "node:test";
import { once } from "node:events";
import { createServer } from "node:http";
import { deliver } from "../backend/sandbox.ts";
import request from "supertest";
process.env.TEST_DB = "1";
process.env.WEBHOOK_KEY = "sandbox-test";
const { app } = await import("../backend/api.ts");
const { db } = await import("../backend/db.ts");
let attempts = 0;
const server = createServer((req, res) => {
  if (++attempts === 1) {
    res.writeHead(503);
    res.end();
  } else app(req, res);
}).listen(0, "127.0.0.1");
await once(server, "listening");
after(async () => {
  server.close();
  await db.close();
});
const post = (path, body, token = "") =>
  request(app)
    .post("/api/v1/" + path)
    .set("Authorization", token)
    .send(body);
let token =
  "Bearer " +
  (
    await post("login", {
      email: "admin@atlas1.test",
      password: "LocalSphere!26",
    })
  ).body.token;
await post("consent", { enabled: true }, token).expect(200);
for (let kind of ["Emails", "Calendar", "Calls", "Leads"])
  test(kind + " signed local callback", async () => {
    let event = { kind, event: "evt-" + kind, name: "Sandbox " + kind };
    let send = () =>
      deliver(
        "http://127.0.0.1:" + server.address().port,
        token,
        process.env.WEBHOOK_KEY,
        event,
      );
    let r = await send();
    console.log({ event, attempt: r.attempt, id: r.result.id });
    assert.equal(r.result.kind, kind);
    assert.equal(r.attempt, kind === "Emails" ? 2 : 1);
    assert.equal((await send()).result.duplicate, true);
  });
test("channel consent blocks even a valid signature until enabled", async () => {
  let event = { kind: "Emails", event: "blocked-1", name: "Restricted" };
  const send = () =>
    deliver(
      "http://127.0.0.1:" + server.address().port,
      token,
      process.env.WEBHOOK_KEY,
      event,
    );
  await post("consent", { kind: "Emails", enabled: false }, token).expect(200);
  await assert.rejects(send(), { status: 403 });
  await post("consent", { kind: "Emails", enabled: true }, token).expect(200);
  assert.equal((await send()).result.kind, "Emails");
});
test("same event ID with changed payload is rejected", async () => {
  await assert.rejects(
    deliver(
      "http://127.0.0.1:" + server.address().port,
      token,
      process.env.WEBHOOK_KEY,
      { kind: "Calls", event: "evt-Calls", name: "different" },
    ),
    { status: 409 },
  );
});
test("stage change schedules one follow-up and rejects invalid rule syntax", async () => {
  await post(
    "items",
    { kind: "Rules", stage: "Calls", name: "Bad", note: "typo" },
    token,
  ).expect(422);
  await post(
    "items",
    {
      kind: "Rules",
      stage: "Calls changed",
      name: "Check in",
      note: "Tasks:1",
    },
    token,
  ).expect(200);
  let call = (await post("items", { kind: "Calls", name: "Check" }, token))
    .body;
  await request(app)
    .put("/api/v1/items/" + call.id)
    .set("Authorization", token)
    .send({ ...call, stage: "Done" })
    .expect(200);
  assert.equal(
    (await db.query("select * from job where source=$1", [call.id])).rows
      .length,
    1,
  );
});
