import { chromium } from "playwright";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, writeFileSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
const ffmpeg = execFileSync(
  ".venv/Scripts/python.exe",
  ["-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
  { encoding: "utf8" },
).trim();
const dir = "evidence/demo-recordings",
  output = dir + "/walkthrough.mp4";
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--disable-background-networking"],
});
const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const shots = [];
let running = true,
  recording,
  encoder,
  frames = 0;
const shot = async (folder, name, meaning) => {
  const path = "assessment-" + folder + "/screenshots/" + name + ".png";
  await p.screenshot({ path: "evidence/" + path });
  shots.push("- [" + name + "](" + path + ") — " + meaning);
};
try {
  await p.goto("http://127.0.0.1:3000", { waitUntil: "networkidle" });
  const click = async (name) => {
    await p.getByRole("button", { name, exact: true }).first().click();
    await pause(1600);
    console.log(frames, name);
  };
  await p.fill("[name=email]", "admin@atlas1.test");
  await p.fill("[name=password]", "LocalSphere!26");
  encoder = spawn(
    ffmpeg,
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-framerate",
      "6",
      "-vcodec",
      "mjpeg",
      "-i",
      "pipe:0",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "17",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      output,
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  recording = (async () => {
    while (running) {
      let start = Date.now();
      let frame = await p.screenshot({ type: "jpeg", quality: 93 });
      if (!encoder.stdin.write(frame)) await once(encoder.stdin, "drain");
      frames++;
      await pause(Math.max(1, 167 - Date.now() + start));
    }
  })();
  await pause(900);
  await click("Sign in");
  await p.getByText("Sales overview").waitFor();
  await pause(1100);
  await click("Contacts");
  await p.getByPlaceholder("Search records").fill("Arun Roy");
  await p.locator("td button").filter({ hasText: "Roy" }).first().click();
  await p.locator("summary").click();
  await p.locator("summary").scrollIntoViewIfNeeded();
  await pause(1800);
  await shot(
    "03-database",
    "Multiple-companies",
    "Existing contact with multiple company relationships",
  );
  await click("Close");
  await click("Pipeline");
  await p.locator(".lane article button").first().click();
  await pause(1600);
  await shot(
    "03-database",
    "Opportunity-pipeline",
    "Opportunity detail with stage and pipeline reference",
  );
  await click("Close");
  await click("Forecast");
  await p.locator(".bar").first().click();
  await pause(1600);
  await shot(
    "06-sales-intelligence",
    "Stage-drilldown",
    "Forecast chart opened a filtered opportunity list",
  );
  await click("Reports");
  await p.getByLabel("Report pipeline").selectOption({ index: 1 });
  await pause(1400);
  await shot(
    "06-sales-intelligence",
    "Pipeline-report",
    "Owner report limited to one pipeline",
  );
  await click("Import");
  await p.locator("[type=file]").setInputFiles("sample.csv");
  await pause(1200);
  await shot(
    "05-python-processing",
    "CSV-selected",
    "Uploaded local sample with editable column mapping",
  );
  await click("Preview");
  await p.getByText(/Import 1 ready/).waitFor();
  await p.getByLabel("phone_points").fill("40");
  await click("Preview");
  await p
    .getByText(/Score 90/)
    .first()
    .waitFor();
  await shot(
    "05-python-processing",
    "Adjusted-score",
    "Preview recalculated using forty phone points",
  );
  await click("Rules");
  await click("New record");
  await shot(
    "07-automation",
    "Builder",
    "Action, threshold, trigger and delay controls",
  );
  await click("Close");
  await click("Settings");
  await click("Monitoring");
  await p.getByText("ready").first().waitFor();
  await shot(
    "14-deployment",
    "Service-readiness",
    "Live service readiness after visiting multiple modules",
  );
  await click("Sign out");
} finally {
  running = false;
  await recording;
  if (encoder) {
    encoder.stdin.end();
    let [status] = await once(encoder, "close");
    if (status !== 0) throw Error("Video encoding failed");
  }
  await browser.close();
  writeFileSync("evidence/demo-index.md", shots.join("\n"));
}
execFileSync(ffmpeg, [
  "-v",
  "error",
  "-xerror",
  "-i",
  output,
  "-f",
  "null",
  "-",
]);
console.log("Decoded successfully", frames, "frames at 6 fps");
