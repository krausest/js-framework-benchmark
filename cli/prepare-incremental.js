// @ts-check
import AdmZip from "adm-zip";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import path from "node:path";
import { getFrameworkTrees, readManifest } from "./build-state.js";

const BUILD_ZIP_URL = "https://github.com/krausest/js-framework-benchmark/releases/download/build-current/build.zip";
// The commit with the results of a run has this message
const RUN_MESSAGE = "^incremental run";
// Always measured as a reference
const REFERENCE = "keyed/vanillajs";

/**
 * @param {string[]} args
 * @returns {string}
 */
function git(args) {
  return execFileSync("git", args, { maxBuffer: 256 * 1024 * 1024 }).toString("utf8");
}

/**
 * Replaces the build output of a framework. Files tracked by git are kept, since they already are up to date.
 * @param {AdmZip} zip
 * @param {string} framework - e.g. "keyed/vue"
 */
function extractFramework(zip, framework) {
  const directory = `frameworks/${framework}`;
  const tracked = git(["ls-files", "-z", "--", directory]).split("\0").filter(Boolean);
  const entries = zip.getEntries().filter((entry) => !entry.isDirectory && entry.entryName.startsWith(`${directory}/`));
  for (const { entryName } of entries) {
    if (entryName.includes("\\") || path.posix.normalize(entryName) !== entryName) {
      throw new Error(`Invalid path in build.zip: ${entryName}`);
    }
  }

  // Otherwise files of the previous build would remain
  if (!tracked.some((file) => file.startsWith(`${directory}/dist/`))) {
    fs.rmSync(`${directory}/dist`, { recursive: true, force: true });
  }
  const files = entries.filter((entry) => !tracked.includes(entry.entryName));
  for (const entry of files) {
    fs.mkdirSync(path.dirname(entry.entryName), { recursive: true });
    fs.writeFileSync(entry.entryName, entry.getData());
  }
  console.log(`  ${framework}: ${files.length} files`);
}

/**
 * Prepares the benchmark of all frameworks that were added or changed since the last incremental run.
 * @param {Object} options
 * @param {string} [options.base] - commit of the last run. Default: the last commit with the message "incremental run"
 * @param {string} [options.buildZip] - use this file instead of downloading it from the release
 * @param {boolean} [options.list] - print only the command
 * @param {boolean} [options.skipOutdated] - leave out frameworks without a current build instead of failing
 */
export async function prepareIncremental({ base, buildZip, list, skipOutdated }) {
  git(["fetch", "--quiet", "origin", "master"]);
  const behind = Number(git(["rev-list", "--count", "HEAD..origin/master"]));
  if (behind > 0) throw new Error(`${behind} commit(s) of origin/master are missing. Run git pull first.`);

  const lastRun = base ?? git(["log", "-1", "-i", "-E", `--grep=${RUN_MESSAGE}`, "--format=%H"]).trim();
  if (!lastRun) throw new Error("There's no commit with the message 'incremental run'. Use --base.");
  console.log(`Last run: ${git(["log", "-1", "--date=short", "--format=%h %cd %s", lastRun, "--"]).trim()}`);

  const trees = getFrameworkTrees("HEAD");
  const oldTrees = getFrameworkTrees(lastRun);
  let frameworks = [...trees.keys()].filter((framework) => trees.get(framework) !== oldTrees.get(framework));
  if (frameworks.length === 0) {
    console.log("No framework was added or changed since then.");
    return;
  }
  for (const framework of frameworks) console.log(`  ${framework}${oldTrees.has(framework) ? "" : " (new)"}`);
  frameworks = [REFERENCE, ...frameworks.filter((framework) => framework !== REFERENCE)];

  if (!list) {
    let zip;
    if (buildZip) {
      zip = new AdmZip(buildZip);
    } else {
      console.log("\nDownloading build.zip");
      const response = await fetch(BUILD_ZIP_URL);
      if (!response.ok) throw new Error(`${BUILD_ZIP_URL}: HTTP ${response.status}`);
      zip = new AdmZip(Buffer.from(await response.arrayBuffer()));
    }

    const manifest = readManifest(zip);
    const outdated = frameworks.filter((framework) => manifest.frameworks[framework]?.tree !== trees.get(framework));
    if (outdated.length > 0) {
      const details = outdated.map((framework) => {
        const failed = manifest.frameworks[framework]?.failedTree === trees.get(framework);
        return `  ${framework}: ${failed ? "the build failed" : "not built yet"}`;
      });
      const message = `build.zip has no current build of these frameworks:\n${details.join("\n")}`;
      if (!skipOutdated)
        throw new Error(`${message}\nFix or wait for the build, or leave them out with --skip-outdated.`);
      console.warn(
        `\nWARNING: ${message}\nThey are left out. The next run won't include them unless they are changed.`
      );
      frameworks = frameworks.filter((framework) => !outdated.includes(framework));
    }

    console.log("Extracting the builds");
    for (const framework of frameworks) extractFramework(zip, framework);
  }

  console.log(`\nStart the server with npm start, then run:\n\nnpm run bench -- --framework ${frameworks.join(" ")}`);
}
