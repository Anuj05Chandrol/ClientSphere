import { once } from "node:events";
import { writeFileSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
import assert from "node:assert/strict";
process.env.TEST_DB = "1";
const { app } = await import("../backend/api.ts");
const { db, rows } = await import("../backend/db.ts");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/api/v1/";
let timings = [],
  snapshots = [],
  failures = [],
  requests = 0;
try {
  await db.exec(
    "insert into item(tenant,owner,kind,name,email,stage,amount,note) select t,case when t=1 then 3 else 9 end,'Leads','Account '||i,'account'||i||'@example.test','Open',0,'' from generate_series(1,10000) i cross join generate_series(1,2) t;analyze item",
  );
  const tenants = await rows(
    "select tenant,count(*) from item where kind='Leads' group by tenant order by tenant",
  );
  let tokens = [];
  for (let t of [1, 2]) {
    const login = await fetch(base + "login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "admin@atlas" + t + ".test",
        password: "LocalSphere!26",
      }),
    });
    assert.ok(login.ok);
    tokens.push((await login.json()).token);
  }
  const extended = process.argv.includes("--extended");
  const started = performance.now();
  async function hit(i, path, full = false) {
    let begin = performance.now();
    let r = await fetch(base + path, {
      headers: { Authorization: "Bearer " + tokens[i % 2] },
      signal: AbortSignal.timeout(15000),
    });
    assert.equal(r.status, 200);
    let text = await r.text(),
      body = JSON.parse(text),
      items = full ? body.items : body;
    assert.ok(items.every((row) => row.tenant === 1 + (i % 2)));
    if (full) {
      assert.equal(body.priority.length, +tenants[i % 2].count);
      snapshots.push({
        tenant: 1 + (i % 2),
        ms: Math.round(performance.now() - begin),
        bytes: Buffer.byteLength(text),
        transferBytes: Number(r.headers.get("content-length")),
        encoding: r.headers.get("content-encoding"),
      });
    } else {
      assert.equal(items.length, 25);
      timings.push(performance.now() - begin);
    }
    requests++;
  }
  while (performance.now() - started < (extended ? 300000 : 120000)) {
    try {
      if (
        !snapshots.length ||
        performance.now() - started > 30000 * snapshots.length
      )
        await hit(snapshots.length, "workspace", true);
      await Promise.all(
        Array.from({ length: 8 }, (_, i) =>
          hit(i, "items/Leads?q=Account&page=" + (1 + ((requests + i) % 300))),
        ),
      );
    } catch (e) {
      failures.push(e.message);
      if (failures.length > 5) break;
    }
    await pause(160);
  }
  timings.sort((a, b) => a - b);
  const percentile = (p) => Math.round(timings[Math.floor(timings.length * p)]);
  const result = {
    tenants,
    seconds: (performance.now() - started) / 1000,
    requests,
    concurrency: 8,
    pages: timings.length,
    p50ms: percentile(0.5),
    p95ms: percentile(0.95),
    p99ms: percentile(0.99),
    snapshots,
    failures,
  };
  writeFileSync(
    extended ? "evidence/endurance.json" : "evidence/load.json",
    JSON.stringify(result, null, 2),
  );
  assert.deepEqual(failures, []);
  assert.ok(result.seconds >= (extended ? 300 : 120) && requests >= 100);
} finally {
  server.close();
  await db.close();
}
