import { firefox, webkit, chromium } from "playwright";
import { resolve } from "node:path";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const shots = [],
  evidence = [];
for (let [engine, options] of [
  [firefox, { executablePath: resolve(".checks/firefox/firefox/firefox.exe") }],
  [webkit, { executablePath: resolve(".checks/webkit/Playwright.exe") }],
  [chromium, { channel: "msedge" }],
]) {
  let name = engine.name(),
    browser;
  try {
    browser = await engine.launch(options);
    const p = await browser.newPage({ viewport: { width: 1360, height: 900 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(14000);
    async function capture(screen) {
      let path =
        "assessment-12-testing/screenshots/" + name + "-" + screen + ".png";
      await p.screenshot({ path: "evidence/" + path });
      shots.push(
        "- [" +
          name +
          " · " +
          screen +
          "](" +
          path +
          ") — " +
          browser.version(),
      );
      console.log(name, screen);
    }
    let click = (label) =>
      p.getByRole("button", { name: label, exact: true }).first().click();
    await p.goto("http://127.0.0.1:3000", {
      waitUntil: "networkidle",
      timeout: 60000,
    });
    await p.locator("[name=email]").fill("admin@atlas1.test");
    await p.locator("[name=password]").fill("LocalSphere!26");
    await p.keyboard.press("Enter");
    await p.getByText("Sales overview").waitFor();
    await capture("dashboard");
    await click("Contacts");
    await p.getByPlaceholder("Search records").fill("Arun Roy");
    await p.locator("td button").first().click();
    await p.locator("summary").click();
    assert.equal(
      await p.locator("details button").filter({ hasText: "✓" }).count(),
      2,
    );
    await capture("relationships");
    await click("Close");
    await click("Pipeline");
    assert.equal(await p.locator(".lane").count(), 6);
    await capture("pipeline");
    await click("Import");
    await p.locator("[type=file]").setInputFiles("sample.csv");
    await click("Preview");
    await p.getByText(/Import 1 ready/).waitFor();
    await capture("preview");
    await click("Sign out");
    await p.getByText("Welcome back").waitFor();
    assert.deepEqual(errors, []);
    evidence.push({ name, version: browser.version(), passed: true });
  } catch (e) {
    console.error(name, e.message.slice(0, 700));
    evidence.push({ name, passed: false });
    process.exitCode = 1;
  } finally {
    await browser?.close();
  }
}
writeFileSync("evidence/browsers.json", JSON.stringify(evidence, null, 2));
writeFileSync("evidence/browser-index.md", shots.join("\n"));
