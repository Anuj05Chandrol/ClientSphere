import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--disable-background-networking"],
});
let shots = [];
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  p.setDefaultTimeout(45000);
  p.on("pageerror", (e) => console.log("page error", e.message));
  p.on("response", (r) => {
    if (r.status() >= 400 || r.url().includes("/api/"))
      console.log(r.status(), r.url().split("?")[0]);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  let root = "http://127.0.0.1:33106";
  let shot = async (name, description, folder = "09-docker") => {
    let path = "assessment-" + folder + "/screenshots/" + name + ".png";
    await p.screenshot({ path: "evidence/" + path });
    shots.push("- [" + name + "](" + path + ") — " + description);
    console.log(name);
  };
  let click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto(root + "/api/v1/health");
  await p
    .getByText(/postgres/)
    .first()
    .waitFor();
  await shot(
    "Container-health",
    "Database and intelligence readiness through the Docker frontend",
  );
  await p.goto(root, { waitUntil: "networkidle", timeout: 180000 });
  await p.fill("[name=email]", "admin@atlas1.test");
  await p.fill("[name=password]", "LocalSphere!26");
  await click("Sign in");
  await p.getByText("Sales overview").waitFor();
  await shot("Container-overview", "Containerized frontend after login");
  await click("Activities");
  let marker = JSON.parse(fs.readFileSync("evidence/persistence.json"));
  await p.getByText(marker.name, { exact: true }).waitFor();
  await shot("Persistent-record", "Activity saved before PostgreSQL restart");
  await click("Import history");
  await p.getByText("Local", { exact: true }).first().waitFor();
  await shot("Container-import", "Batch created after restart");
  await click("Settings");
  await p.getByText("Additional teams").waitFor();
  await shot("Container-policy", "Role and team access controls in Docker");
  await click("Monitoring");
  await p.getByText("ready").first().waitFor();
  await shot("Container-monitor", "Live application monitoring");
  await click("Sign out");
  for (let [path, title] of [
    ["/api/v1/query?query=crm_requests_total", "Requests"],
    ["/api/v1/query?query=crm_uptime_seconds", "Uptime"],
    ["/api/v1/targets", "Targets"],
  ]) {
    const r = await p.goto("http://127.0.0.1:39090" + path);
    assert.equal(r.status(), 200);
    await shot(title, "Prometheus " + path, "14-deployment");
  }
} finally {
  fs.writeFileSync("evidence/docker-index.md", shots.join("\n"));
  await browser.close();
}
