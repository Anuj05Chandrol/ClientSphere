import fs from "node:fs";
for (let f of [
  "app",
  "backend",
  "database",
  "package.json",
  "tsconfig.json",
  "postcss.config.cjs",
  "next.config.mjs",
])
  fs.cpSync(f, ".linux/app/" + f, { recursive: true });
for (let d of ["pg", "venv", "app/node_modules"])
  fs.mkdirSync(".linux/" + d, { recursive: true });
