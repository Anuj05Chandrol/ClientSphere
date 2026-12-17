import fs from "node:fs";
import assert from "node:assert/strict";
const owners = fs.readFileSync(".github/CODEOWNERS", "utf8");
const gate = fs
  .readFileSync("evidence/quality.log", "utf8")
  .includes("Quality checks passed");
const review = ({ branch, paths, approvals, tests }) => {
  let required = ["@crm-reviewers"];
  for (let path of paths) {
    for (let line of owners.trim().split(/\r?\n/)) {
      let [pattern, owner] = line.split(" ");
      if (("/" + path).startsWith(pattern)) required.push(owner);
    }
  }
  return (
    branch.startsWith("feature/") &&
    gate &&
    tests &&
    required.every((r) => approvals.includes(r))
  );
};
const change = {
  branch: "feature/edge-integrity",
  paths: ["database/003.sql", "backend/api.ts"],
  approvals: ["@crm-reviewers", "@database-reviewers", "@security-reviewers"],
  tests: true,
};
for (let [label, patch, expected] of [
  ["direct main", { branch: "main" }, false],
  [
    "missing database reviewer",
    { approvals: ["@crm-reviewers", "@security-reviewers"] },
    false,
  ],
  ["failed checks", { tests: false }, false],
  ["complete synthetic review", {}, true],
]) {
  const result = review({ ...change, ...patch });
  console.log("SIMULATION", label, result ? "allowed" : "blocked");
  assert.equal(result, expected);
}
