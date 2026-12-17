import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--disable-background-networking"],
});
try {
  let p = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  p.setDefaultTimeout(8000);
  p.on("pageerror", console.error);
  let shots = [];
  async function shot(name, folder = "01-frontend") {
    let path = "assessment-" + folder + "/screenshots/" + name + ".png";
    await p.screenshot({ path: "evidence/" + path });
    shots.push("- [" + name + "](" + path + ")");
    console.log(name);
  }
  let click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto("http://127.0.0.1:3000", {
    waitUntil: "networkidle",
    timeout: 45000,
  });
  await shot("Login");
  for (let role of ["admin", "sales", "manager", "marketing", "support"]) {
    await p.fill("[name=email]", role + "@atlas1.test");
    await p.fill("[name=password]", "LocalSphere!26");
    await click("Sign in");
    await p.getByText("Sales overview").waitFor();
    await shot(role + "-dashboard", "04-access-control");
    if (role === "admin") {
      for (let name of [
        "Leads",
        "Contacts",
        "Companies",
        "Opportunities",
        "Pipeline",
        "Activities",
        "Tasks",
        "Calls",
        "Emails",
        "Pipelines",
        "Rules",
        "Forecast",
        "Monitoring",
        "Reports",
        "Settings",
        "Timeline",
        "Priorities",
        "Team",
        "Audit",
        "Executions",
        "Integrations",
        "Import",
      ]) {
        await click(name);
        if (name === "Monitoring") await p.getByText("ready").first().waitFor();
        await shot(
          name,
          {
            Monitoring: "14-deployment",
            Reports: "06-sales-intelligence",
            Settings: "04-access-control",
            Priorities: "06-sales-intelligence",
            Timeline: "01-frontend",
            Integrations: "08-integrations",
            Executions: "07-automation",
            Rules: "07-automation",
            Forecast: "06-sales-intelligence",
            Audit: "04-access-control",
            Team: "04-access-control",
            Import: "05-python-processing",
          }[name],
        );
        if (
          ["Contacts", "Opportunities", "Leads", "Companies", "Rules"].includes(
            name,
          )
        ) {
          await p.locator("td button").first().click();
          if (await p.locator("summary").count())
            await p.locator("summary").click();
          await shot(name + "-profile");
          await click("Close");
        }
      }
      await p.locator("[type=file]").setInputFiles("sample.csv");
      await click("Preview");
      await p.getByText(/Import 1 ready/).waitFor();
      await shot("Duplicate-and-score", "05-python-processing");
    }
    await click("Sign out");
  }
  await click("Create a workspace");
  await p.fill("[name=email]", "demo" + Date.now() + "@capture.test");
  await p.fill("[name=password]", "EvidenceOnly!26");
  await click("Register");
  await p.getByText("Sales overview").waitFor();
  await click("Import");
  await p.locator("[type=file]").setInputFiles("sample.csv");
  await click("Preview");
  await p.getByText(/Import 2 ready/).click();
  await p.getByText("Changes saved").waitFor();
  await click("Import history");
  await p.getByText("Ava Park").first().waitFor();
  await shot("Batch-results", "05-python-processing");
  await click("Duplicates");
  await shot("Repeated-address", "15-incidents");
  await click("Keep existing");
  await p.getByText(/0 rows/).waitFor();
  await shot("Reviewed-duplicate", "15-incidents");
  await click("Integrations");
  await click("Enable consent");
  await p.getByText("Revoke consent").waitFor();
  for (let k of ["Emails", "Calendar", "Calls", "Leads"]) {
    await click("Integrations");
    await click("Simulate " + k);
    await p.getByText("Changes saved").waitFor();
    await click(k);
    await p.getByText("Sandbox " + k, { exact: true }).waitFor();
    await shot("Sandbox-" + k, "08-integrations");
  }
  await click("Audit");
  await shot("Delivery-log", "08-integrations");
  await click("Leads");
  await p.setViewportSize({ width: 390, height: 844 });
  await click("Toggle sidebar");
  await shot("Mobile-leads");
  await click("Toggle sidebar");
  await click("Timeline");
  await p.getByText("Activity timeline").waitFor();
  await shot("Mobile-timeline");
  await p.setViewportSize({ width: 1440, height: 950 });
  await click("Toggle sidebar");
  await click("Sign out");
  await p.goto("http://127.0.0.1:4100/docs/", { waitUntil: "networkidle" });
  await p.getByText("ClientSphere", { exact: false }).first().waitFor();
  await shot("Swagger", "13-api-documentation");
  fs.writeFileSync("evidence/screenshot-index.md", shots.join("\n"));
} finally {
  await browser.close();
}
