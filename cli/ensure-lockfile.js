// @ts-check
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import path from "node:path";
import { validateLockfileUrls } from "./helpers/lockfile-validation.js";

/**
 * @param {string} frameworkPath
 * @returns {string | null} reason why npm ci can't be used or null if the lockfile is fine
 */
function findLockfileProblem(frameworkPath) {
  if (!fs.existsSync(path.join(frameworkPath, "package-lock.json"))) return "package-lock.json is missing";

  const { valid, violations } = validateLockfileUrls(frameworkPath);
  if (!valid) return `package-lock.json refers to other registries than registry.npmjs.org (${violations[0]})`;

  try {
    execFileSync("npm", ["ci", "--dry-run", "--ignore-scripts"], { cwd: frameworkPath, stdio: "inherit" });
  } catch {
    return "npm ci rejects package-lock.json, most likely it doesn't match package.json";
  }
  return null;
}

/**
 * Makes sure that `npm run rebuild-ci` can be used: Creates package-lock.json if it's missing or unusable.
 * In a GitHub workflow the step outputs "regenerated" and "reason" are set.
 * @param {string} framework - e.g. "keyed/vue"
 */
export function ensureLockfile(framework) {
  const frameworkPath = path.join("frameworks", framework);
  if (!fs.existsSync(path.join(frameworkPath, "package.json"))) {
    console.log(`ERROR: no package.json found in ${frameworkPath}`);
    process.exit(1);
  }

  const reason = findLockfileProblem(frameworkPath);
  if (reason) {
    console.log(`Creating a new package-lock.json for ${framework}: ${reason}`);
    fs.rmSync(path.join(frameworkPath, "package-lock.json"), { force: true });
    execFileSync("npm", ["install", "--package-lock-only", "--ignore-scripts"], {
      cwd: frameworkPath,
      stdio: "inherit",
    });
  } else {
    console.log(`package-lock.json of ${framework} is fine`);
  }

  if (process.env.GITHUB_OUTPUT) {
    const singleLineReason = (reason ?? "").replace(/[\r\n]+/g, " ");
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `regenerated=${reason !== null}\nreason=${singleLineReason}\n`);
  }
}
