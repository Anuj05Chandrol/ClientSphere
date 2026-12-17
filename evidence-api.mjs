import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const root = "http://127.0.0.1:4100/api/v1/";
let browser = await chromium.launch({
  channel: "msedge",
  args: ["--disable-background-networking"],
});
let shots = [];
try {
  let page = await browser.newPage({ viewport: { width: 1320, height: 800 } });
  async function shot(folder, title, description) {
    let path = "assessment-" + folder + "/screenshots/" + title + ".png";
    await page.screenshot({ path: "evidence/" + path });
    shots.push("- [" + title + "](" + path + ") — " + description);
    console.log(title);
  }
  async function read(path, title, code, folder = "02-backend") {
    let r = await page.goto(root + path);
    assert.equal(r.status(), code);
    let data = await r.json();
    fs.mkdirSync("evidence/assessment-02-backend/api-evidence", {
      recursive: true,
    });
    fs.writeFileSync(
      "evidence/assessment-02-backend/api-evidence/" + title + ".json",
      JSON.stringify(data, null, 2),
    );
    await shot(folder, title, "GET " + path + " returned HTTP " + code);
  }
  await read("items/Leads", "Missing-session", 401);
  await read("health", "Readiness", 200);
  const login = await page.request.post(root + "login", {
    data: { email: "admin@atlas1.test", password: "LocalSphere!26" },
  });
  let { token } = await login.json();
  let headers = { Authorization: "Bearer " + token };
  await page.setExtraHTTPHeaders(headers);
  try {
    await read("items/Contacts?page=0", "Invalid-page", 422);
    await read("items/Contacts?q=Park&sort=name", "Filtered-contacts", 200);
    await read("items/Opportunities?sort=amount", "Sorted-deals", 200);
    await read("items/Companies?page=2", "Empty-page", 200);
    await read("items/Leads?page=2", "Second-page", 200);
  } finally {
    await page.request.post(root + "logout", { headers });
    await page.setExtraHTTPHeaders({});
  }
  await page.goto("http://127.0.0.1:4100/docs/", { waitUntil: "networkidle" });
  for (const path of [
    "/login",
    "/items",
    "/relationships",
    "/import",
    "/events",
  ]) {
    let block = page
      .locator(".opblock")
      .filter({
        has: page.locator('.opblock-summary-path[data-path="' + path + '"]'),
      })
      .first();
    await block.locator(".opblock-summary").click();
    await block.locator(".opblock-body").waitFor();
    await block.evaluate((e) => e.scrollIntoView({ block: "start" }));
    await shot(
      "13-api-documentation",
      "Swagger-" + path.slice(1),
      "Interactive POST contract for " + path,
    );
    await block.locator(".opblock-summary").click();
  }
} finally {
  fs.writeFileSync("evidence/api-screenshot-index.md", shots.join("\n"));
  await browser.close();
}
