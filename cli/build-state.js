// @ts-check
import AdmZip from "adm-zip";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import path from "node:path";
import { getIncludeInBuildEntries } from "./zip.js";

/*
Incremental handling of build.zip for the GitHub workflows.

build.zip contains a manifest that records for each framework the git tree hash of the directory it was built from.
Comparing those hashes with a commit tells which frameworks must be rebuilt. All others are copied from the
previous build.zip, so there's never a need to rebuild everything.
*/

export const MANIFEST_NAME = "build-manifest.json";

// Changes to these files can break the build or check of any framework
const INFRASTRUCTURE =
  /^(cli\/|server\/|webdriver-ts\/(?!results\.json$)|\.github\/|cli\.js$|package(-lock)?\.json$|\.nvmrc$)/;
const INFRASTRUCTURE_TEST_FRAMEWORKS = ["keyed/vanillajs"];

/**
 * @typedef {Object} ManifestEntry
 * @property {string} [tree] - git tree hash the files in build.zip were built from. Missing if there was no successful build.
 * @property {string} [commit]
 * @property {string} [builtAt]
 * @property {string} [node]
 * @property {string} [run] - URL of the workflow run
 * @property {string} [failedTree] - git tree hash of the last failed build
 */

/**
 * @typedef {Object} Manifest
 * @property {number} version
 * @property {string} commit
 * @property {number} runNumber
 * @property {Record<string, ManifestEntry>} frameworks
 */

/**
 * @param {string[]} args
 * @returns {Buffer}
 */
function git(args) {
  return execFileSync("git", args, { maxBuffer: 256 * 1024 * 1024 });
}

/**
 * Returns the git tree hashes of all frameworks that have a package.json.
 * @param {string} ref
 * @returns {Map<string, string>} e.g. "keyed/vue" => tree hash
 */
export function getFrameworkTrees(ref) {
  const split = (/** @type {Buffer} */ output) => output.toString("utf8").split("\0").filter(Boolean);

  const withPackageJSON = new Set(
    split(git(["ls-tree", "-r", "-z", "--name-only", ref, "frameworks/"]))
      .map((file) => /^frameworks\/((?:keyed|non-keyed)\/[^/]+)\/package\.json$/.exec(file)?.[1])
      .filter((framework) => framework !== undefined)
  );

  /** @type {Map<string, string>} */
  const trees = new Map();
  for (const line of split(git(["ls-tree", "-z", ref, "frameworks/keyed/", "frameworks/non-keyed/"]))) {
    const match = /^\d+ tree ([0-9a-f]+)\tframeworks\/(.+)$/.exec(line);
    if (!match || !withPackageJSON.has(match[2])) continue;
    const [, tree, framework] = match;
    // The name ends up in shell commands and artifact names
    if (!/^[\w.-]+\/[\w.-]+$/.test(framework) || framework.includes("__")) {
      throw new Error(`Unsupported framework name "${framework}"`);
    }
    trees.set(framework, tree);
  }
  return trees;
}

/**
 * @param {AdmZip} zip
 * @returns {Manifest}
 */
export function readManifest(zip) {
  const entry = zip.getEntry(MANIFEST_NAME);
  if (!entry) throw new Error(`The zip contains no ${MANIFEST_NAME}. Use init-manifest to create it.`);
  return JSON.parse(entry.getData().toString("utf8"));
}

/**
 * @param {string} framework
 * @returns {string} name of the artifact the build job uploads
 */
function artifactName(framework) {
  return `build-${framework.replace("/", "__")}`;
}

/**
 * Prints the frameworks to build as a JSON array.
 * @param {Object} options
 * @param {string} options.ref
 * @param {string} [options.base] - compare with this commit (pull requests)
 * @param {string} [options.buildZip] - compare with the manifest of this build.zip (master)
 * @param {string} [options.frameworks] - explicit list separated by spaces or commas, or "all"
 */
export function printChangedFrameworks({ ref, base, buildZip, frameworks }) {
  const trees = getFrameworkTrees(ref);
  /** @type {string[]} */
  let result;

  if (frameworks?.trim() === "all") {
    result = [...trees.keys()];
  } else if (frameworks?.trim()) {
    result = frameworks.split(/[\s,]+/).filter(Boolean);
    const unknown = result.filter((framework) => !trees.has(framework));
    if (unknown.length > 0) throw new Error(`Unknown framework(s): ${unknown.join(", ")}`);
  } else if (base) {
    const baseTrees = getFrameworkTrees(base);
    result = [...trees.keys()].filter((framework) => trees.get(framework) !== baseTrees.get(framework));
    const changedFiles = git(["diff", "--name-only", "-z", base, ref]).toString("utf8").split("\0");
    if (changedFiles.some((file) => INFRASTRUCTURE.test(file))) {
      result.push(...INFRASTRUCTURE_TEST_FRAMEWORKS.filter((framework) => trees.has(framework)));
    }
  } else if (buildZip) {
    const manifest = readManifest(new AdmZip(buildZip));
    result = [...trees]
      .filter(([framework, tree]) => {
        const entry = manifest.frameworks[framework];
        // A failed build is only repeated if the framework was changed or if it's requested explicitly
        return entry?.tree !== tree && entry?.failedTree !== tree;
      })
      .map(([framework]) => framework);
  } else {
    throw new Error("One of --base, --build-zip or --frameworks is required");
  }

  console.log(JSON.stringify([...new Set(result)].sort()));
}

/**
 * Copies a file from one zip to another. Attributes are not copied, thus symlinks become regular files.
 * @param {AdmZip.IZipEntry} entry
 * @param {AdmZip} target
 */
function copyEntry(entry, target) {
  const copy = target.addFile(entry.entryName, entry.getData());
  copy.header.time = entry.header.time;
}

/**
 * Reads the result of a build job. Its content is untrusted, since the job executed the code of the framework and its
 * dependencies. Only files that belong to the build output of that framework are accepted.
 * @param {string} zipPath
 * @param {string} framework
 * @param {any} packageJSON
 * @returns {AdmZip.IZipEntry[]}
 */
function readBuildResult(zipPath, framework, packageJSON) {
  const prefix = `frameworks/${framework}/`;
  const allowed = ["dist", ...getIncludeInBuildEntries(packageJSON)].map((entry) => entry.replace(/\/+$/, ""));

  const files = new AdmZip(zipPath).getEntries().filter((entry) => !entry.isDirectory);
  return files.filter((entry) => {
    const name = entry.entryName;
    const relative = name.slice(prefix.length);
    const isSafe = name.startsWith(prefix) && !name.includes("\\") && !name.split("/").includes("..");
    if (!isSafe) throw new Error(`unexpected file ${JSON.stringify(name)}`);
    // package-lock.json is taken from git
    if (relative === "package-lock.json") return false;
    if (!allowed.some((entry) => relative === entry || relative.startsWith(`${entry}/`))) {
      throw new Error(`file ${JSON.stringify(name)} is neither in dist nor in includeInBuild`);
    }
    return true;
  });
}

/**
 * @param {Manifest} manifest
 * @param {Map<string, string>} trees
 * @param {string} repositoryURL
 * @returns {string} markdown for the release
 */
function createNotes(manifest, trees, repositoryURL) {
  const outdated = [...trees].filter(([framework, tree]) => manifest.frameworks[framework]?.tree !== tree);
  const commit = repositoryURL
    ? `[${manifest.commit.slice(0, 8)}](${repositoryURL}/commit/${manifest.commit})`
    : manifest.commit.slice(0, 8);
  const lines = [
    "Automatically updated build of all frameworks on master. Official builds are attached to the chrome releases.",
    "",
    `Commit: ${commit}, frameworks: ${trees.size}, outdated: ${outdated.length}`,
  ];
  if (outdated.length > 0) {
    lines.push("", "The latest version of these frameworks couldn't be built:", "");
    for (const [framework] of outdated) {
      const hasOldBuild = manifest.frameworks[framework]?.tree !== undefined;
      lines.push(`- ${framework} (${hasOldBuild ? "contains the previous build" : "not included"})`);
    }
  }
  return lines.join("\n") + "\n";
}

/**
 * Creates a new build.zip from the previous one and the results of the build jobs.
 * @param {Object} options
 * @param {string} options.ref
 * @param {string} options.buildZip - previous build.zip
 * @param {string} options.output
 * @param {string} [options.parts] - directory with <artifact name>/framework.zip for each successful build
 * @param {string} [options.planned] - JSON array of the frameworks that should have been built
 * @param {string} [options.notes] - file for the release notes
 */
export function mergeZip({ ref, buildZip, output, parts, planned = "[]", notes }) {
  const env = process.env;
  const repositoryURL = env.GITHUB_REPOSITORY ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}` : "";
  const commit = git(["rev-parse", ref]).toString("utf8").trim();
  const trees = getFrameworkTrees(ref);
  const plannedFrameworks = new Set(JSON.parse(planned));
  const oldZip = new AdmZip(buildZip);
  const oldManifest = readManifest(oldZip);
  const runNumber = Number(env.GITHUB_RUN_NUMBER ?? oldManifest.runNumber);

  if (runNumber < oldManifest.runNumber) {
    throw new Error(
      `build.zip was already updated by the newer run ${oldManifest.runNumber}. Start a new run instead.`
    );
  }

  /** @type {Map<string, AdmZip.IZipEntry[]>} */
  const oldFiles = new Map();
  for (const entry of oldZip.getEntries()) {
    const framework = /^frameworks\/([^/]+\/[^/]+)\/./.exec(entry.entryName)?.[1];
    if (!framework || entry.isDirectory) continue;
    if (!oldFiles.has(framework)) oldFiles.set(framework, []);
    oldFiles.get(framework)?.push(entry);
  }

  const zip = new AdmZip();
  /** @type {Manifest} */
  const manifest = { version: 1, commit, runNumber, frameworks: {} };
  let rejected = false;

  for (const [framework, tree] of trees) {
    const oldEntry = oldManifest.frameworks[framework];
    const partPath = parts ? path.join(parts, artifactName(framework), "framework.zip") : undefined;

    if (plannedFrameworks.has(framework) && partPath && fs.existsSync(partPath)) {
      try {
        const packageJSON = JSON.parse(git(["show", `${ref}:frameworks/${framework}/package.json`]).toString("utf8"));
        const lockfile = git(["show", `${ref}:frameworks/${framework}/package-lock.json`]);
        // Read everything before adding the first file, such that a broken zip can't be added partially
        const files = readBuildResult(partPath, framework, packageJSON);
        files.forEach((entry) => entry.getData());

        zip.addFile(`frameworks/${framework}/package-lock.json`, lockfile);
        files.forEach((entry) => copyEntry(entry, zip));
        manifest.frameworks[framework] = {
          tree,
          commit,
          builtAt: new Date().toISOString(),
          node: process.version,
          ...(repositoryURL && { run: `${repositoryURL}/actions/runs/${env.GITHUB_RUN_ID}` }),
        };
        console.log(`updated ${framework} (${files.length} files)`);
        continue;
      } catch (error) {
        rejected = true;
        const message = String(error instanceof Error ? error.message : error).replace(/[\r\n]+/g, " ");
        console.log(`::error::Build result of ${framework} was rejected: ${message}`);
      }
    }

    // Not rebuilt or failed: keep the previous build, if there's one
    (oldFiles.get(framework) ?? []).forEach((entry) => copyEntry(entry, zip));
    if (plannedFrameworks.has(framework)) {
      console.log(`build of ${framework} failed, keeping the previous one`);
      manifest.frameworks[framework] = { ...oldEntry, failedTree: tree };
    } else if (oldEntry) {
      manifest.frameworks[framework] = oldEntry;
    }
  }

  for (const framework of oldFiles.keys()) {
    if (!trees.has(framework)) console.log(`removed ${framework}`);
  }

  zip.addFile(MANIFEST_NAME, Buffer.from(JSON.stringify(manifest, null, 2) + "\n"));
  zip.writeZip(output);
  if (notes) fs.writeFileSync(notes, createNotes(manifest, trees, repositoryURL));
  if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `rejected=${rejected}\n`);
}

/**
 * One-time migration: Adds a manifest to a build.zip that was created by `npm run zip`.
 * Assumes that all frameworks were built from ref and verifies that as far as possible with the lockfiles.
 * @param {Object} options
 * @param {string} options.ref
 * @param {string} options.buildZip
 * @param {string} options.output
 */
export function initManifest({ ref, buildZip, output }) {
  const commit = git(["rev-parse", ref]).toString("utf8").trim();
  const trees = getFrameworkTrees(ref);
  const zip = new AdmZip(buildZip);

  const problems = [];
  for (const framework of trees.keys()) {
    const lockfile = `frameworks/${framework}/package-lock.json`;
    const entry = zip.getEntry(lockfile);
    if (!entry) problems.push(`${framework}: not in ${buildZip}`);
    else if (!entry.getData().equals(git(["show", `${ref}:${lockfile}`]))) {
      problems.push(`${framework}: package-lock.json differs from ${ref}`);
    }
  }
  if (problems.length > 0) throw new Error(`${buildZip} doesn't match ${ref}:\n${problems.join("\n")}`);

  /** @type {Manifest} */
  const manifest = { version: 1, commit, runNumber: 0, frameworks: {} };
  for (const [framework, tree] of trees) manifest.frameworks[framework] = { tree, commit };
  zip.addFile(MANIFEST_NAME, Buffer.from(JSON.stringify(manifest, null, 2) + "\n"));
  zip.writeZip(output);
  console.log(`Added manifest for ${trees.size} frameworks to ${output}`);
}
