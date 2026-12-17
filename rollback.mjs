import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const staging = new PGlite();
await staging.exec(readFileSync("database/001.sql", "utf8"));
await staging.exec(
  "insert into org(name) values('Staging');insert into member(tenant,email,team,role) values(1,'test@example.test','West','admin');insert into item(tenant,owner,kind,name) values(1,1,'Contacts','Fixture')",
);
const snapshot = await staging.dumpDataDir();
await staging.exec(readFileSync("database/002.sql", "utf8"));
await staging.exec(readFileSync("database/003.sql", "utf8"));
await staging.exec(readFileSync("database/004.sql", "utf8"));
await staging.exec(readFileSync("database/005.sql", "utf8"));
const check = async (db) =>
  (
    await db.query(
      "select name,to_regclass('retired_key')::text as migrated from item where id=1",
    )
  ).rows[0];
console.log("Staged", await check(staging));
await staging.exec("update item set name='Injected regression'");
assert.equal((await check(staging)).name, "Injected regression");
console.log("Failed smoke fixture", await check(staging));
await staging.close();
const restored = new PGlite({ loadDataDir: snapshot });
assert.deepEqual(await check(restored), { name: "Fixture", migrated: null });
console.log("Recovered baseline", await check(restored));
await restored.close();
