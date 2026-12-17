import { chromium } from "playwright";
import { once } from "node:events";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
process.env.TEST_DB = "1";
const { app } = await import("./backend/api.ts");
const { db, rows } = await import("./backend/db.ts");
const { processJobs } = await import("./backend/jobs.ts");
let server = app.listen(0, "127.0.0.1");
await once(server, "listening");
let base = "http://127.0.0.1:" + server.address().port + "/api/v1/";
let browser = await chromium.launch({
  channel: "msedge",
  args: ["--disable-background-networking"],
});
let shots = [];
try {
  let p = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  p.setDefaultTimeout(10000);
  await p.route("**/api/v1/**", async (route) => {
    let response = await route.fetch({
      url: base + route.request().url().split("/api/v1/")[1],
    });
    await route.fulfill({ response });
  });
  await p.goto("http://127.0.0.1:3000", {
    waitUntil: "networkidle",
    timeout: 45000,
  });
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.fill("[name=email]", "admin@atlas1.test");
  await p.fill("[name=password]", "LocalSphere!26");
  await click("Sign in");
  await p.getByText("Sales overview").waitFor();
  const token = await p.evaluate(() => sessionStorage.token);
  async function call(path, data, method = "POST") {
    let r = await p.request.fetch(base + path, {
      method,
      headers: { Authorization: "Bearer " + token },
      data,
    });
    assert.equal(r.status(), 200);
    return r.json();
  }
  async function view(page, title, folder, description) {
    await p.reload({ waitUntil: "networkidle" });
    await click(page);
    let path = "assessment-" + folder + "/screenshots/" + title + ".png";
    await p.screenshot({ path: "evidence/" + path });
    shots.push("- [" + title + "](" + path + ") — " + description);
    console.log(title);
  }
  const save = (data) => call("items", data);
  let rule = await save({
    kind: "Rules",
    name: "Route West",
    stage: "Leads",
    owner: 6,
    note: "Assign",
  });
  let before = await save({ kind: "Leads", name: "Routing before" });
  await view(
    "Leads",
    "Routing-before",
    "15-incidents",
    "Lead assigned to the West representative",
  );
  await call(
    "items/" + rule.id,
    { ...rule, name: "Route East", owner: 3 },
    "PUT",
  );
  let after = await save({ kind: "Leads", name: "Routing after" });
  assert.equal(before.owner, 6);
  assert.equal(after.owner, 3);
  await view(
    "Leads",
    "Routing-after",
    "15-incidents",
    "Next lead assigned to East after rule correction",
  );
  await save({
    kind: "Rules",
    name: "Review incoming call",
    stage: "Calls",
    note: "Tasks:5",
  });
  let source = await save({ kind: "Calls", name: "Pilot call", parent: 27 });
  await view(
    "Rules",
    "Active-rules",
    "07-automation",
    "Assignment and call rules",
  );
  await view(
    "Executions",
    "Pending-action",
    "07-automation",
    "Scheduled follow-up before fault injection",
  );
  await db.query("update job set action='ProviderOffline' where source=$1", [
    source.id,
  ]);
  for (let i = 0; i < 3; i++) {
    await db.exec("update job set due=now()");
    await processJobs();
    console.log(await rows("select id,source,attempts,status from job"));
  }
  await view(
    "Executions",
    "Retry-limit",
    "15-incidents",
    "Job failed after three forced due times",
  );
  await click("Retry as task");
  await p.getByText("Changes saved").waitFor();
  await processJobs();
  await view(
    "Executions",
    "Recovered",
    "15-incidents",
    "Manual retry produced Complete",
  );
  await view(
    "Tasks",
    "Recovered-task",
    "07-automation",
    "Follow-up task generated once",
  );
  assert.equal(
    (
      await rows(
        "select id from item where kind='Tasks' and name='Review incoming call'",
      )
    ).length,
    1,
  );
  await view(
    "Audit",
    "Workflow-audit",
    "07-automation",
    "Execution and retry audit trail",
  );
  let deal = await save({
    kind: "Opportunities",
    name: "Renewal pilot",
    stage: "Discovery",
    amount: 30000,
    pipeline: 241,
    custom: { label: "Territory", value: "South" },
  });
  await call("relationships", { a: deal.id, b: 3, share: true, remove: false });
  await view(
    "Opportunities",
    "Deal-value",
    "03-database",
    "New opportunity in a valid pipeline",
  );
  await click("Renewal pilot");
  await p.locator("summary").click();
  await p.locator("summary").scrollIntoViewIfNeeded();
  await p.screenshot({
    path: "evidence/assessment-03-database/screenshots/Team-and-field.png",
  });
  shots.push(
    "- [Team and field](assessment-03-database/screenshots/Team-and-field.png) — Custom territory and explicit opportunity membership",
  );
  await view(
    "Timeline",
    "Related-call",
    "03-database",
    "Call linked to a contact in timeline",
  );
  await view(
    "Reports",
    "Gross-and-weighted",
    "15-incidents",
    "Gross and probability-adjusted totals by owner",
  );
  await view(
    "Forecast",
    "Weighted-stages",
    "15-incidents",
    "Forecast using weighted stages",
  );
  console.log(
    "Integrity snapshot",
    await rows("select * from attribute"),
    await rows("select * from collaborator"),
    await rows("select * from activity_link"),
    await rows("select * from job"),
  );
  await call("import", {
    content:
      "name,email,phone\nTara Lake,tara@example.test,\nTara Green,tara@example.test,5550101144",
  });
  await view(
    "Duplicates",
    "Match-review",
    "05-python-processing",
    "Newly imported duplicate candidate",
  );
  await p.getByText("Merge fields", { exact: true }).click();
  await p.locator('input[value="phone"]').check();
  await p.screenshot({
    path: "evidence/assessment-05-python-processing/screenshots/Field-selection.png",
  });
  shots.push(
    "- [Field selection](assessment-05-python-processing/screenshots/Field-selection.png) — User selects only the phone update",
  );
  p.once("dialog", (dialog) => dialog.accept());
  await click("Apply selected fields");
  await p.getByText(/0 rows/).waitFor();
  const merged = await rows(
    "select name,phone from item where email='tara@example.test'",
  );
  assert.deepEqual(merged, [{ name: "Tara Lake", phone: "5550101144" }]);
  console.log("Merged exactly one field", merged);
  const start = performance.now();
  const contacts = await rows(
    "select id from item where kind='Contacts' and tenant=1",
  );
  const previous = [];
  for (let c of contacts)
    previous.push(
      ...(await rows("select a,b from link where tenant=1 and a=$1", [c.id])),
    );
  const mid = performance.now();
  const bulk = await rows(
    "select a,b from link where tenant=1 and a in(select id from item where tenant=1 and kind='Contacts')",
  );
  const end = performance.now();
  assert.deepEqual(previous, bulk);
  const comparison = {
    scope: "Isolated test database",
    contacts: contacts.length,
    baseline: { queries: contacts.length + 1, milliseconds: mid - start },
    optimized: { queries: 1, milliseconds: end - mid },
    sameRows: true,
    rows: bulk,
  };
  console.log(comparison);
  writeFileSync(
    "evidence/query-comparison.json",
    JSON.stringify(comparison, null, 2),
  );
  app.get("/diagnostic/reporting", (_, res) =>
    res.type("text/plain").send(JSON.stringify(comparison, null, 2)),
  );
  await p.goto(new URL("/diagnostic/reporting", base).href);
  await p.screenshot({
    path: "evidence/assessment-15-incidents/screenshots/Query-comparison.png",
  });
  shots.push(
    "- [Query comparison](assessment-15-incidents/screenshots/Query-comparison.png) — Isolated diagnostic endpoint showing measured SQL counts and durations",
  );
  console.log("Audit", await rows("select * from audit order by id"));
} finally {
  writeFileSync("evidence/incident-screenshot-index.md", shots.join("\n"));
  await browser.close();
  server.close();
  await db.close();
}
