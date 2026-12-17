import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { scryptSync, randomBytes, createHash } from "node:crypto";
export const hash = (v: string) => createHash("sha256").update(v).digest("hex");
export function password(v: string, s = randomBytes(16).toString("hex")) {
  return s + "." + scryptSync(v, s, 64).toString("hex");
}
import pg from "pg";
function postgres() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  return {
    query: pool.query.bind(pool),
    exec: pool.query.bind(pool),
    close: () => pool.end(),
    async transaction(fn) {
      const c = await pool.connect();
      try {
        await c.query("BEGIN");
        let result = await fn(Object.assign(c, { exec: c.query.bind(c) }));
        await c.query("COMMIT");
        return result;
      } catch (e) {
        await c.query("ROLLBACK");
        throw e;
      } finally {
        c.release();
      }
    },
  };
}
export const db: any =
  process.env.DATABASE_URL && !process.env.TEST_DB
    ? postgres()
    : new PGlite(process.env.TEST_DB ? "memory://" : "./data");
await db.exec(readFileSync("database/001.sql", "utf8"));
export const rows = async (sql: string, args: any[] = [], tx: any = db) =>
  (await tx.query(sql, args)).rows;
export const stages = [
  "Discovery",
  "Qualified",
  "Proposal",
  "Negotiation",
  "Won",
  "Lost",
];
if (!(await rows("select id from org")).length)
  await db.transaction(async (t) => {
    for (const tenant of [1, 2]) {
      await t.query("insert into org(name) values($1)", [
        tenant === 1 ? "Atlas Studio" : "Birch Labs",
      ]);
      for (const role of [
        "admin",
        "manager",
        "sales",
        "marketing",
        "support",
        "sales2",
      ])
        await t.query(
          "insert into member(tenant,email,password,role,team) values($1,$2,$3,$4,$5)",
          [
            tenant,
            role + "@atlas" + tenant + ".test",
            password("LocalSphere!26"),
            role.replace("2", ""),
            role === "sales2" ? "West" : "East",
          ],
        );
    }
    const brands = [
      "Juniper",
      "Nimbus",
      "Beacon",
      "Cobalt",
      "Orchid",
      "Copper",
      "Drift",
      "Horizon",
      "Elm",
      "Vale",
    ];
    for (const [kind, count] of Object.entries({
      Companies: 25,
      Contacts: 50,
      Leads: 110,
      Opportunities: 32,
      Activities: 8,
      Tasks: 7,
      Calls: 4,
      Emails: 4,
      Pipelines: 2,
      Rules: 1,
    })) {
      for (let i = 0; i < count; i++) {
        let brand =
          brands[i % 10] +
          [" Labs", " Systems", " Studio", " Works"][Math.floor(i / 10) % 4];
        let person =
          [
            "Mira",
            "Arun",
            "Jo",
            "Isha",
            "Theo",
            "Nila",
            "Sam",
            "Dev",
            "Rae",
            "Kim",
          ][i % 10] +
          " " +
          "Roy Singh Chen Reed Park Bell Shah Mills Kim Patel Wood".split(" ")[
            Math.floor(i / 10)
          ];
        let deal = kind === "Opportunities",
          human = ["Leads", "Contacts"].includes(kind);
        await t.query(
          "insert into item(tenant,owner,kind,name,email,stage,amount,note) values(1,$1,$2,$3,$4,$5,$6,$7)",
          [
            i % 5 ? 3 : 6,
            kind,
            human
              ? person
              : deal
                ? brand + " · Renewal"
                : kind === "Companies"
                  ? brand
                  : kind === "Rules"
                    ? "Welcome call"
                    : kind === "Pipelines"
                      ? ["Expansion", "Inbound"][i]
                      : "Follow up with " + brand,
            human ? kind.toLowerCase() + i + "@example.test" : null,
            deal ? stages[i % 6] : kind === "Rules" ? "Leads" : "Open",
            deal ? 3500 + 1350 * i : 0,
            human ? brand : "",
          ],
        );
      }
    }
    await t.exec(
      "insert into link values(1,27,2),(1,27,3);insert into collaborator values(1,186,3);insert into audit(tenant,uid,event) values(1,1,'Workspace initialized')",
    );
  });
await db.transaction(async (t) => {
  await t.exec(
    "create table if not exists migrations(version int primary key,applied timestamptz default now())",
  );
  if (
    (
      await rows(
        "insert into migrations(version) values(2) on conflict do nothing returning version",
        [],
        t,
      )
    ).length
  )
    await t.exec(readFileSync("database/002.sql", "utf8"));
  if (
    (
      await rows(
        "insert into migrations(version) values(3) on conflict do nothing returning version",
        [],
        t,
      )
    ).length
  )
    await t.exec(readFileSync("database/003.sql", "utf8"));
  if (
    (
      await rows(
        "insert into migrations(version) values(4) on conflict do nothing returning version",
        [],
        t,
      )
    ).length
  )
    await t.exec(readFileSync("database/004.sql", "utf8"));
  if (
    (
      await rows(
        "insert into migrations(version) values(5) on conflict do nothing returning version",
        [],
        t,
      )
    ).length
  )
    await t.exec(readFileSync("database/005.sql", "utf8"));
});
