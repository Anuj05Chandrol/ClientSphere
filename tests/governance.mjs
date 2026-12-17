import { after, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
process.env.TEST_DB = "1";
const { app } = await import("../backend/api.ts");
const { db, rows } = await import("../backend/db.ts");
after(() => db.close());
const call = (who, path, method = "get", body = {}) =>
  request(app)
    [method]("/api/v1/" + path)
    .set("Authorization", "Bearer " + who)
    .send(body);
const login = async (who) =>
  (
    await call("", "login", "post", {
      email: who + ".test",
      password: "LocalSphere!26",
    }).expect(200)
  ).body.token;
let admin = await login("admin@atlas1"),
  sales = await login("sales@atlas1"),
  foreign = await login("admin@atlas2"),
  manager = await login("manager@atlas1");
const setting = (v) => call(admin, "settings", "post", v).expect(200);
const west = async () =>
  (await call(sales, "workspace").expect(200)).body.items.find(
    (i) => i.id === 1,
  );
test("team reader, editor and revocation respect tenant boundaries", async () => {
  assert.equal(await west(), undefined);
  const grant = (access) =>
    setting({ action: "access", id: 3, team: "West", access });
  await grant("reader");
  let row = await west();
  assert.ok(row);
  await call(sales, "items/1", "put", row).expect(403);
  await grant("editor");
  await call(sales, "items/1", "put", { ...row, name: "West revision" }).expect(
    200,
  );
  assert.equal((await west()).name, "West revision");
  await grant("remove");
  assert.equal(await west(), undefined);
  await call(foreign, "settings", "post", {
    action: "access",
    id: 3,
    team: "West",
    access: "editor",
  }).expect(404);
});
test("resource denial blocks create, update and delete", async () => {
  const data = { name: "Locked", kind: "Leads" };
  const { body: r } = await call(sales, "items", "post", data).expect(200);
  await setting({
    action: "permission",
    role: "sales",
    resource: "Leads",
    write: false,
  });
  await call(sales, "items", "post", data).expect(403);
  for (let method of ["put", "delete"])
    await call(sales, "items/" + r.id, method, r).expect(403);
  await setting({
    action: "permission",
    role: "sales",
    resource: "Leads",
    write: true,
  });
});
test("concurrent import replay, stale rename and tenant-safe removal", async () => {
  const send = (content) =>
    call(admin, "import", "post", { content }).set(
      "Idempotency-Key",
      "batch-1",
    );
  const csv = "name,email\nD,d@demo.test";
  let [a, b] = await Promise.all([
    send(csv).expect(200),
    send(csv).expect(200),
  ]);
  assert.deepEqual(a.body, b.body);
  await send(csv + "x").expect(409);
  const batches = (await call(admin, "imports")).body;
  assert.equal(batches.length, 1);
  let url = "imports/" + batches[0].id;
  await call(foreign, url).expect(404);
  await call(sales, url).expect(403);
  await call(manager, url, "patch", { title: "Qualified", version: 1 }).expect(
    200,
  );
  await call(manager, url, "patch", { title: "Stale", version: 1 }).expect(409);
  await call(manager, url, "delete", { version: 2 }).expect(403);
  await call(admin, url, "delete", { version: 2 }).expect(200);
  assert.equal(
    (await rows("select id from item where email='d@demo.test'")).length,
    1,
  );
  assert.equal((await rows("select id from import_record")).length, 0);
});
test("masked notes and directory never returned to support", async () => {
  let token = await login("support@atlas1");
  let state = (await call(token, "workspace")).body;
  assert.ok(
    state.items.length > 0 &&
      state.items.every((i) => !i.email && !i.note && !i.phone),
  );
  assert.ok(
    state.members.every((m) => m.id === state.u.id || !m.email.includes("@")),
  );
});
test("read only managers cannot change relationship edges", async () => {
  await setting({
    action: "permission",
    role: "manager",
    resource: "Contacts",
    write: false,
  });
  await call(manager, "relationships", "post", {
    a: 27,
    b: 2,
    share: false,
    remove: true,
  }).expect(403);
  assert.equal((await rows("select * from link where a=27")).length, 2);
});
test("retired idempotency keys prevent resurrection after deletion", async () => {
  const payload = { name: "One time", kind: "Contacts" };
  const create = () =>
    call(admin, "items", "post", payload).set("Idempotency-Key", "retire");
  const [first, replayed] = await Promise.all([
    create().expect(200),
    create().expect(200),
  ]);
  assert.equal(first.body.id, replayed.body.id);
  await call(admin, "items/" + first.body.id, "delete", { version: 1 }).expect(
    200,
  );
  await create().expect(409);
  await call(admin, "import", "post", { content: "name,email\nD,d@demo.test" })
    .set("Idempotency-Key", "batch-1")
    .expect(409);
});
test("duplicate field merge is scoped, version checked and atomic", async () => {
  let content =
    "name,email,phone\nInitial,merge@test.test,\nRevised,merge@test.test,5551234567";
  await call(admin, "import", "post", { content }).expect(200);
  let state = (await call(admin, "workspace")).body;
  let target = state.items.find((i) => i.email === "merge@test.test"),
    duplicate = state.history.find((i) => i.details.state === "Duplicate");
  let action = {
    action: "merge",
    id: duplicate.id,
    lead: target.id,
    version: target.version,
    fields: ["phone"],
  };
  await call(foreign, "settings", "post", action).expect(404);
  await call(admin, "settings", "post", { ...action, version: 11 }).expect(409);
  await setting(action);
  await call(admin, "settings", "post", action).expect(404);
  let [row] = await rows("select name,phone,version from item where id=$1", [
    target.id,
  ]);
  assert.deepEqual(row, { name: "Initial", phone: "5551234567", version: 2 });
});
test("parallel list load with tenant checks", async () => {
  let start = performance.now();
  for (let k = 0; k < 10; k++)
    await Promise.all(
      Array.from({ length: 10 }, async (_, i) => {
        const result = await call(
          i % 2 ? admin : foreign,
          "items/Leads",
        ).expect(200);
        assert.equal(result.body.length, i % 2 ? 25 : 0);
      }),
    );
  console.log("100 filtered reads in ms", performance.now() - start);
});
