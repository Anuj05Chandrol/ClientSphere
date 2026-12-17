import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
if (fs.existsSync("running.pid")) throw Error("Stop the application first");
async function fingerprint(db) {
  let result = {};
  for (let { tablename } of (
    await db.query(
      "select tablename from pg_tables where schemaname='public' order by tablename",
    )
  ).rows) {
    if (!/^[a-z_]+$/.test(tablename)) throw Error("Unexpected table");
    result[tablename] = (
      await db.query(
        'select count(*) as records,md5(string_agg(row_to_json(t)::text,chr(10) order by row_to_json(t)::text)) as digest from "' +
          tablename +
          '" t',
      )
    ).rows[0];
  }
  return result;
}
let db = new PGlite("./data");
let before = await fingerprint(db);
await db.close();
const path = "backups/" + Date.now();
fs.cpSync("data", path, { recursive: true });
fs.cpSync(path, path + "-restore", { recursive: true });
let restored = new PGlite(path + "-restore");
let after = await fingerprint(restored);
await restored.exec(
  "begin;update item set name='Regression' where id=1;rollback;",
);
assert.deepEqual(await fingerprint(restored), before);
assert.deepEqual(before, after);
await restored.close();
console.log({ path, before, after });
