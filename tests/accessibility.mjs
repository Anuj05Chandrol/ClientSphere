import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--disable-background-networking"],
});
const report = [],
  shots = [];
try {
  const context = await browser.newContext({
    viewport: { width: 1024, height: 768 },
  });
  const p = await context.newPage();
  p.setDefaultTimeout(15000);
  const audit = async (name) => {
    let r = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    report.push({
      name,
      passes: r.passes.length,
      incomplete: r.incomplete.length,
      review: r.incomplete.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          reason: n.failureSummary,
        })),
      })),
      violations: r.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        description: v.help,
        count: v.nodes.length,
        example: v.nodes[0].failureSummary,
        target: v.nodes[0].target,
      })),
    });
    console.log(
      name,
      r.passes.length,
      r.violations.map((v) => v.id),
    );
    let path = "assessment-12-testing/screenshots/tablet-" + name + ".png";
    await p.screenshot({ path: "evidence/" + path });
    for (const issue of report.at(-1).review) {
      assert.equal(issue.id, "color-contrast");
      for (const node of issue.nodes) {
        const measurement = await p.locator(node.target[0]).evaluate((el) => {
          el.scrollIntoView({ block: "center" });
          const rect = el.getBoundingClientRect();
          const visible = el.contains(
            document.elementFromPoint(
              rect.x + rect.width / 2,
              rect.y + rect.height / 2,
            ),
          );
          let bg = el;
          while (getComputedStyle(bg).backgroundColor === "rgba(0, 0, 0, 0)")
            bg = bg.parentElement;
          const foreground = getComputedStyle(el).color,
            background = getComputedStyle(bg).backgroundColor;
          function luminance(color) {
            if (!color.startsWith("rgb(")) throw Error(color);
            const [r, g, b] = color
              .match(/[0-9]+/g)
              .map((n) => Number(n) / 255)
              .map((v) =>
                v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
              );
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          }
          const a = luminance(foreground),
            b = luminance(background);
          return {
            visible,
            foreground,
            background,
            ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
          };
        });
        Object.assign(node, measurement);
        assert.ok(
          measurement.visible && measurement.ratio >= 4.5,
          JSON.stringify(node),
        );
      }
    }
    shots.push(
      "- [" +
        name +
        "](" +
        path +
        ") — 1024 × 768 keyboard and accessibility run",
    );
  };
  await p.goto("http://127.0.0.1:3000", {
    waitUntil: "networkidle",
    timeout: 60000,
  });
  await audit("Login");
  await p.keyboard.press("Tab");
  assert.equal(await p.evaluate(() => document.activeElement.name), "email");
  await p.keyboard.type("admin@atlas1.test");
  await p.keyboard.press("Tab");
  await p.keyboard.type("LocalSphere!26");
  await p.keyboard.press("Enter");
  await p.getByText("Sales overview").waitFor();
  await audit("Overview");
  for (let page of [
    "Leads",
    "Pipeline",
    "Import",
    "Settings",
    "Import history",
  ]) {
    let control = p.getByRole("button", { name: page, exact: true }).first();
    await control.focus();
    await p.keyboard.press("Enter");
    await p
      .locator("h1")
      .getByText(page, { exact: true })
      .or(p.locator("h1").filter({ hasText: page }))
      .first()
      .waitFor();
    await audit(page.replaceAll(" ", "-"));
  }
  await p.getByRole("button", { name: "Sign out" }).click();
  assert.ok(report.every((s) => !s.violations.length));
} finally {
  writeFileSync("evidence/accessibility.json", JSON.stringify(report, null, 2));
  writeFileSync("evidence/tablet-index.md", shots.join("\n"));
  await browser.close();
}
