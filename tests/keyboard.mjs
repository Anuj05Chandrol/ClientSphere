import { firefox, webkit, chromium } from "playwright";
import { resolve } from "node:path";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { AxeBuilder } from "@axe-core/playwright";
const results = [];
for (const [engine, options] of [
  [chromium, { channel: "msedge" }],
  [firefox, { executablePath: resolve(".checks/firefox/firefox/firefox.exe") }],
  [webkit, { executablePath: resolve(".checks/webkit/Playwright.exe") }],
]) {
  const browser = await engine.launch(options);
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(12000);
    const key = (k) => p.keyboard.press(k);
    const button = (name) =>
      p.getByRole("button", { name, exact: true }).first();
    await p.goto("http://127.0.0.1:3000", {
      waitUntil: "networkidle",
      timeout: 60000,
    });
    await p.locator("[name=email]").fill("admin@atlas1.test");
    await key("Tab");
    await p.keyboard.type("LocalSphere!26");
    await key("Enter");
    await button("Leads").focus();
    await key("Enter");
    const add = button("New record");
    await add.focus();
    assert.equal(await button("Leads").getAttribute("aria-current"), "page");
    assert.ok((await p.title()).includes("Leads"));
    await key("Enter");
    const dialog = p.getByRole("dialog", { name: /Leads/ });
    await dialog.waitFor();
    for (const k of ["Shift+Tab", "Tab", "Tab", "Tab"]) {
      await key(k);
      assert.ok(
        await dialog.evaluate((d) => d.contains(document.activeElement)),
      );
    }
    const r = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const result = {
      engine: engine.name(),
      passes: r.passes.length,
      violations: r.violations.map((v) => [v.id, v.nodes[0].failureSummary]),
      review: r.incomplete.map((v) => v.id),
    };
    console.log(result);
    await key("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.ok(
      await add.evaluate(
        (b) =>
          b === document.activeElement &&
          getComputedStyle(b).outlineStyle !== "none",
      ),
    );
    await p.setViewportSize({ width: 320, height: 640 });
    await button("Toggle sidebar").click();
    await p.waitForTimeout(300);
    result.width = await p.evaluate(() => document.documentElement.scrollWidth);
    result.focusRestored = true;
    console.log(result);
    results.push(result);
    writeFileSync("evidence/keyboard.json", JSON.stringify(results, null, 2));
  } finally {
    await browser.close();
  }
}
assert.ok(results.every((r) => !r.violations.length && r.width <= 320));
