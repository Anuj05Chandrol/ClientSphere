import { spawn } from "node:child_process";
import fs from "node:fs";
if (fs.existsSync("running.pid"))
  throw Error("Already running. Use stop.bat before restarting");
const tasks = [
  [
    ".venv/Scripts/python.exe",
    ["-m", "uvicorn", "intelligence:app", "--port", "8100"],
  ],
  [
    process.execPath,
    ["--env-file-if-exists=.env", "--import", "tsx", "backend/start.ts"],
  ],
  [
    process.execPath,
    ["node_modules/next/dist/bin/next", "dev", "--webpack", "-H", "127.0.0.1"],
  ],
];
let children = tasks.map(([cmd, args]) =>
  spawn(cmd, args, {
    stdio: "inherit",
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
  }),
);
fs.writeFileSync("running.pid", String(process.pid));
setInterval(() => {
  if (!fs.existsSync("running.pid")) {
    children.forEach((c) => c.kill());
    process.exit();
  }
}, 500);
