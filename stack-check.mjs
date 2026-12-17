import assert from "node:assert/strict";
import { writeFileSync, readFileSync } from "node:fs";
const root = "http://127.0.0.1:33106/api/v1/";
let token = "";
async function call(path, body) {
  let r = await fetch(root + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });
  console.log(path, r.status);
  assert.equal(r.status, 200);
  return r.json();
}
console.log(await call("health"));
token = (
  await call("login", {
    email: "admin@atlas1.test",
    password: "LocalSphere!26",
  })
).token;
try {
  if (process.argv.includes("--write")) {
    let r = await call("items", {
      kind: "Activities",
      name: "Persistence check " + Date.now(),
    });
    writeFileSync(
      "evidence/persistence.json",
      JSON.stringify({ id: r.id, name: r.name }),
    );
    console.log("Created", r.id);
  }
  let marker = JSON.parse(readFileSync("evidence/persistence.json"));
  let data = await call("workspace");
  assert.ok(
    data.items.some((i) => i.id === marker.id && i.name === marker.name),
  );
  console.log(
    "Verified",
    marker.id,
    "records",
    data.items.length,
    "projected",
    data.forecast.projection,
  );
  if (process.argv.includes("--verify")) {
    let csv = "name,email\nLocal,local" + Date.now() + "@example.test";
    let result = await call("import", { content: csv });
    assert.equal(result[0].state, "Ready");
    let batches = await call("imports");
    console.log("Batch persisted", batches[0]);
    assert.equal(batches[0].total, 1);
  }
} finally {
  await call("logout", {});
}
