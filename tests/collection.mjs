import { readFileSync } from "node:fs";
import Ajv from "ajv";
import assert from "node:assert/strict";
const api = JSON.parse(readFileSync("evidence/openapi.json"));
const validator = new Ajv({ nullable: true, allErrors: true });
function check(schema, value) {
  const validate = validator.compile(schema);
  assert.ok(validate(value), JSON.stringify(validate.errors?.slice(0, 3)));
}
import request from "supertest";
import { test, after } from "node:test";
import { createHmac } from "node:crypto";
process.env.TEST_DB = "1";
process.env.WEBHOOK_KEY = "test-only";
const { db } = await import("../backend/db.ts");
const { app } = await import("../backend/api.ts");
after(() => db.close());
const collection = JSON.parse(readFileSync("evidence/postman.json"));
let token = "",
  id;
for (const path of [
  "health",
  "register",
  "login",
  "refresh",
  "workspace",
  "settings",
  "items/Contacts",
  "items",
  "items/{{itemId}}",
  "relationships",
  "preview",
  "import",
  "imports",
  "imports/{{batchId}}",
  "consent",
  "events",
  "simulate",
  "retry",
  "logout",
]) {
  for (const { request: r } of collection.item.filter(
    (i) => i.request.url === "{{base}}/" + path,
  ))
    test(r.method + " " + path, async () => {
      let body = JSON.parse(r.body?.raw || "{}");
      if (r.method === "DELETE") body.version = 2;
      let res = await request(app)
        [r.method.toLowerCase()](
          "/api/v1/" +
            path.replace("{{itemId}}", id).replace("{{batchId}}", "1"),
        )
        .set("Authorization", "Bearer " + token)
        .set(
          "X-Signature",
          createHmac("sha256", "test-only")
            .update(JSON.stringify(body))
            .digest("hex"),
        )
        .send(body)
        .expect(path === "retry" ? 409 : 200);
      const key =
        "/" +
        path
          .replace("{{itemId}}", "{id}")
          .replace("{{batchId}}", "{id}")
          .replace("items/Contacts", "items/{kind}");
      const op = api.paths[key][r.method.toLowerCase()];
      check(
        op.responses[res.status].content["application/json"].schema,
        res.body,
      );
      if (op.requestBody)
        check(op.requestBody.content["application/json"].schema, body);
      assert.ok(res.headers["x-request-id"]);
      if (res.body.token) token = res.body.token;
      if (path === "items") id = res.body.id;
    });
}
