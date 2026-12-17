import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const run = (...args) =>
  execFileSync(
    "docker",
    ["compose", "-f", "compose.offline.yml", "exec", "-T", "db", ...args],
    { encoding: "utf8", timeout: 60000 },
  ).trim();
let name = "recovery_" + randomBytes(6).toString("hex");
let archive = "/var/lib/postgresql/data/" + name + ".dump";
const sql = (db, stmt) =>
  run("psql", "-U", "postgres", "-d", db, "-At", "-c", stmt);
function digest(db) {
  const tables = sql(
    db,
    "select tablename from pg_tables where schemaname='public' order by tablename",
  ).split(/\r?\n/);
  assert.ok(tables.length > 20 && tables.every((t) => /^[a-z_]+$/.test(t)));
  return sql(
    db,
    tables
      .map(
        (t) =>
          "select '" +
          t +
          "',count(*),md5(string_agg(row_to_json(x)::text,chr(10) order by row_to_json(x)::text)) from \"" +
          t +
          '" x',
      )
      .join(" union all ") + " order by 1",
  );
}
console.log("Isolated recovery database", name);
let before = digest("postgres");
run("pg_dump", "-U", "postgres", "-Fc", "-f", archive, "postgres");
run("createdb", "-U", "postgres", name);
run(
  "pg_restore",
  "--exit-on-error",
  "--single-transaction",
  "-U",
  "postgres",
  "-d",
  name,
  archive,
);
let after = digest(name);
assert.equal(before, after);
console.log("Matching counts and digests", after);
console.log("PASS");
