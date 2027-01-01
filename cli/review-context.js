// @ts-check
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import path from "node:path";

/*
Prepares a directory with everything that's needed to review a pull request with the skill review-pr, such that the
reviewing agent needs neither a shell nor network access.

The pull request is untrusted: its files are only read from git and copied. Nothing is installed or executed.
*/

const SKILL = ".agents/skills/review-pr/SKILL.md";
const PR_CHECK = ".github/workflows/pr-check.yml";
const REGISTRY = "https://registry.npmjs.org/";
const MAX_FILE_SIZE = 200 * 1024;

/**
 * @param {string} command
 * @param {string[]} args
 * @returns {Buffer}
 */
function run(command, args) {
  return execFileSync(command, args, { maxBuffer: 256 * 1024 * 1024 });
}

/**
 * @param {string[]} args
 * @returns {string[]} the NUL separated entries of the output
 */
function gitList(args) {
  return run("git", args).toString("utf8").split("\0").filter(Boolean);
}

/**
 * @param {string} commit
 * @param {string} file
 * @returns {any} parsed JSON, undefined if the file doesn't exist, null if it isn't a JSON object
 */
function readJSON(commit, file) {
  if (gitList(["ls-tree", "-z", "--name-only", commit, "--", file]).length === 0) return undefined;
  try {
    const json = JSON.parse(run("git", ["cat-file", "blob", `${commit}:${file}`]).toString("utf8"));
    return typeof json === "object" ? json : null;
  } catch {
    return null;
  }
}

/**
 * Copies the files of a directory from a commit.
 * @param {string} commit
 * @param {string} directory
 * @param {string} output
 * @returns {string[]} files that were not copied, with the reason
 */
function exportFiles(commit, directory, output) {
  const skipped = [];
  for (const line of gitList(["ls-tree", "-r", "-l", "-z", commit, "--", `${directory}/`])) {
    const match = /^(\d+) (\w+) ([0-9a-f]+) +(\d+|-)\t(.+)$/s.exec(line);
    if (!match) throw new Error(`Unexpected output of git ls-tree: ${JSON.stringify(line)}`);
    const [, mode, , object, size, file] = match;

    const isSafe = !file.includes("\\") && !file.split("/").some((part) => ["", ".", "..", ".git"].includes(part));
    if (!isSafe) throw new Error(`Unsafe path in pull request: ${JSON.stringify(file)}`);

    if (path.basename(file) === "package-lock.json") continue;
    if (!mode.startsWith("100")) skipped.push(`${file}: symlink or submodule`);
    else if (Number(size) > MAX_FILE_SIZE) skipped.push(`${file}: too large (${size} bytes)`);
    else {
      const target = path.join(output, file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, run("git", ["cat-file", "blob", object]));
    }
  }
  return skipped;
}

/**
 * @param {string} location - key in the packages object of package-lock.json
 * @returns {string} name used to import the package
 */
function importName(location) {
  return location.slice(location.lastIndexOf("node_modules/") + "node_modules/".length);
}

/**
 * @param {string} location - key in the packages object of package-lock.json
 * @param {any} entry
 * @returns {string} name of the package in the registry
 */
function packageName(location, entry) {
  return entry.name ?? importName(location);
}

/**
 * Extracts what's relevant for a supply chain review from package-lock.json.
 * @param {any} lockfile - of the pull request
 * @param {any} baseLockfile
 */
export function compareLockfiles(lockfile, baseLockfile) {
  if (lockfile === undefined) return { status: "missing" };
  if (!lockfile?.packages) return { status: "invalid or too old, it contains no packages" };

  /** @param {any} json */
  const entries = (json) => Object.entries(json?.packages ?? {}).filter(([location]) => location !== "");
  const oldPackages = new Map(entries(baseLockfile));
  const result = {
    status: "present",
    lockfileVersion: lockfile.lockfileVersion,
    /** @type {string[]} */ added: [],
    /** @type {string[]} */ changed: [],
    /** @type {string[]} */ removed: [],
    /** @type {string[]} */ newAliases: [],
    /** @type {string[]} */ unexpectedSources: [],
    /** @type {string[]} */ missingIntegrity: [],
    /** @type {string[]} */ integrityChangedForSameVersion: [],
    /** @type {string[]} */ newInstallScripts: [],
  };

  for (const [location, entry] of entries(lockfile)) {
    const old = oldPackages.get(location);
    oldPackages.delete(location);
    const name = packageName(location, entry);
    const id = `${name}@${entry.version} (${location})`;

    if (!old) result.added.push(id);
    else if (old.version !== entry.version || packageName(location, old) !== name) {
      result.changed.push(`${id}, was ${packageName(location, old)}@${old.version}`);
    } else if (old.integrity && old.integrity !== entry.integrity) {
      result.integrityChangedForSameVersion.push(id);
    }

    if (entry.hasInstallScript && !(old?.hasInstallScript && old.version === entry.version)) {
      result.newInstallScripts.push(id);
    }
    const isNewAlias = name !== importName(location) && (!old || packageName(location, old) !== name);
    if (isNewAlias) result.newAliases.push(`${id} is imported as ${importName(location)}`);
    // Bundled packages are part of the package that contains them, so they have no source of their own
    if (entry.inBundle && !entry.resolved) continue;
    if (!String(entry.resolved).startsWith(`${REGISTRY}${name}/-/`)) {
      result.unexpectedSources.push(`${id}: ${entry.resolved}`);
    }
    if (!entry.integrity) result.missingIntegrity.push(id);
  }
  result.removed = [...oldPackages].map(([location, entry]) => `${packageName(location, entry)}@${entry.version}`);
  return result;
}

/**
 * @param {string} url
 * @returns {Promise<any>} parsed JSON or undefined if it doesn't exist
 */
async function fetchJSON(url) {
  /** @type {Record<string, string>} */
  const headers = {};
  if (url.startsWith("https://api.github.com/") && process.env.GH_TOKEN) {
    headers.authorization = `Bearer ${process.env.GH_TOKEN}`;
  }
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

/** @type {Record<string, (path: string) => string>} */
const REPOSITORY_APIS = {
  "github.com": (path) => `https://api.github.com/repos/${path}`,
  "gitlab.com": (path) => `https://gitlab.com/api/v4/projects/${encodeURIComponent(path)}`,
  "gitee.com": (path) => `https://gitee.com/api/v5/repos/${path}`,
  "codeberg.org": (path) => `https://codeberg.org/api/v1/repos/${path}`,
};

/**
 * @param {string} url - e.g. git+https://github.com/vuejs/core.git, gitlab:owner/name or owner/name for GitHub
 * @returns {{host: string, path: string} | undefined} undefined if the host isn't supported
 */
function parseRepositoryURL(url) {
  const full = url
    .trim()
    .replace(/^(github|gitlab):(?!\/)/, "$1.com/")
    .replace(/^([\w-]+\/[\w.-]+)$/, "github.com/$1");
  const match = /^(?:[a-z+]+:\/\/)?(?:[\w.-]+@)?(?:www\.)?([a-z.]+)[/:]([^?#]+)/i.exec(full);
  const host = match?.[1].toLowerCase() ?? "";
  if (!match || !Object.hasOwn(REPOSITORY_APIS, host)) return undefined;

  // GitLab has nested groups and separates them from paths in the repository with /-/
  const segments = match[2]
    .replace(/\/-\/.*$/, "")
    .split("/")
    .filter(Boolean);
  const path = (host === "gitlab.com" ? segments : segments.slice(0, 2)).map((segment) =>
    segment.replace(/\.git$/, "")
  );
  if (path.length < 2 || path.some((segment) => !/^[\w.-]+$/.test(segment) || /^\.*$/.test(segment))) return undefined;
  return { host, path: path.join("/") };
}

/**
 * Checks whether there's a public source repository.
 * @param {unknown} url
 */
async function lookupRepository(url) {
  if (typeof url !== "string" || !url) return "not specified";
  const repository = parseRepositoryURL(url);
  if (!repository) return { url, error: "unsupported host or invalid URL" };
  try {
    const data = await fetchJSON(REPOSITORY_APIS[repository.host](repository.path));
    if (!data || data.private || (data.visibility && data.visibility !== "public")) return { url, public: false };
    return {
      url,
      public: true,
      name: data.full_name ?? data.path_with_namespace,
      created: data.created_at,
      archived: data.archived ?? undefined,
    };
  } catch (error) {
    return { url, error: String(error instanceof Error ? error.message : error) };
  }
}

/**
 * Looks up a package in the npm registry and its source repository.
 * @param {string} name
 * @param {string | undefined} version - exact version, if known
 */
async function lookupPackage(name, version) {
  if (!/^(@[a-z0-9~_.-]+\/)?[a-z0-9~_.-]+$/i.test(name)) return { error: "invalid package name" };
  try {
    const npm = await fetchJSON(REGISTRY + name.replace("/", "%2f"));
    if (!npm) return { onNpm: false };

    const manifest = npm.versions?.[version ?? ""];
    const scripts = Object.keys(manifest?.scripts ?? {});
    const repository = manifest?.repository ?? npm.repository;
    const repositoryURL = typeof repository === "string" ? repository : repository?.url;
    const result = {
      onNpm: true,
      version,
      versionOnNpm: manifest !== undefined,
      versionPublished: npm.time?.[version ?? ""],
      firstPublished: npm.time?.created,
      latestVersion: npm["dist-tags"]?.latest,
      installScripts: scripts.filter((script) => ["preinstall", "install", "postinstall"].includes(script)),
      repository: await lookupRepository(repositoryURL),
    };
    return result;
  } catch (error) {
    return { error: String(error instanceof Error ? error.message : error) };
  }
}

/**
 * @param {string} commit
 * @param {string} base
 * @param {string} directory - e.g. frameworks/keyed/vue
 */
async function collectFrameworkFacts(commit, base, directory) {
  const packageJSON = readJSON(commit, `${directory}/package.json`);
  const basePackageJSON = readJSON(base, `${directory}/package.json`);
  const lockfile = readJSON(commit, `${directory}/package-lock.json`);

  /** @param {any} json */
  const dependencies = (json) => ({ ...json?.devDependencies, ...json?.dependencies });
  const oldDependencies = dependencies(basePackageJSON);
  const versionFrom = String(packageJSON?.["js-framework-benchmark"]?.frameworkVersionFromPackage ?? "");
  const names = new Set(versionFrom.split(":").filter(Boolean));
  for (const [name, version] of Object.entries(dependencies(packageJSON))) {
    if (oldDependencies[name] !== version) names.add(name);
  }

  /** @type {Record<string, any>} */
  const packages = {};
  for (const name of names) {
    packages[name] = await lookupPackage(name, lockfile?.packages?.[`node_modules/${name}`]?.version);
  }
  return {
    isNew: basePackageJSON === undefined,
    lockfile: compareLockfiles(lockfile, readJSON(base, `${directory}/package-lock.json`)),
    // The library and all new or updated direct dependencies
    packages,
    declaredRepository: await lookupRepository(packageJSON?.["js-framework-benchmark"]?.repoURL),
  };
}

/**
 * @param {string} commit
 * @returns {any} result of the latest run of the workflow pr-check.yml
 */
function getCheckResult(commit) {
  const api = (/** @type {string} */ url) =>
    JSON.parse(run("gh", ["api", `repos/{owner}/{repo}/${url}`]).toString("utf8"));
  const check = api(`actions/runs?event=pull_request&head_sha=${commit}`).workflow_runs.find(
    (/** @type {any} */ workflowRun) => workflowRun.path === PR_CHECK
  );
  // Runs that wait for an approval are completed with the conclusion action_required
  if (!check || check.conclusion === "action_required") return "not run yet";

  const { jobs } = api(`actions/runs/${check.id}/jobs?per_page=100`);
  const { artifacts } = api(`actions/runs/${check.id}/artifacts?per_page=100`);
  return {
    url: check.html_url,
    result: check.conclusion ?? check.status,
    jobs: Object.fromEntries(jobs.map((/** @type {any} */ job) => [job.name, job.conclusion ?? job.status])),
    generatedLockfiles: artifacts
      .map((/** @type {any} */ artifact) => artifact.name)
      .filter((/** @type {string} */ name) => name.startsWith("package-lock-")),
  };
}

/**
 * @param {string} number - of the pull request
 * @param {Object} options
 * @param {string} options.output - directory that will be created
 */
export async function createReviewContext(number, { output }) {
  if (!/^\d+$/.test(number)) throw new Error(`Invalid pull request number ${JSON.stringify(number)}`);
  if (fs.existsSync(output)) throw new Error(`${output} already exists`);

  const fields = "number,url,title,state,author,baseRefOid,headRefOid";
  const pullRequest = JSON.parse(run("gh", ["pr", "view", number, "--json", fields]).toString("utf8"));
  const commit = pullRequest.headRefOid;
  // GitHub provides the commits of all pull requests in this repository, including those from forks
  const refs = [pullRequest.baseRefOid, `refs/pull/${number}/head`];
  run("git", ["fetch", "--quiet", "--no-tags", "--no-write-fetch-head", "origin", ...refs]);
  const base = run("git", ["merge-base", pullRequest.baseRefOid, commit]).toString("utf8").trim();

  const diff = ["diff", "--no-ext-diff", "--no-textconv", "--no-renames"];
  const changedFiles = gitList([...diff, "--name-only", "-z", base, commit]);
  if (changedFiles.length === 0) throw new Error("The pull request contains no changes");
  const directories = [
    ...new Set(changedFiles.map((file) => /^frameworks\/(?:keyed|non-keyed)\/[^/]+(?=\/)/.exec(file)?.[0])),
  ].filter((directory) => directory !== undefined);

  fs.mkdirSync(output, { recursive: true });
  fs.copyFileSync(SKILL, path.join(output, "SKILL.md"));
  fs.writeFileSync(path.join(output, "changed-files.txt"), run("git", [...diff, "--name-status", base, commit]));
  fs.writeFileSync(
    path.join(output, "changes.diff"),
    run("git", [...diff, base, commit, "--", ".", ":(exclude,glob)**/package-lock.json"])
  );

  /** @type {string[]} */
  const skippedFiles = [];
  /** @type {Record<string, any>} */
  const implementations = {};
  for (const directory of directories) {
    skippedFiles.push(...exportFiles(commit, directory, path.join(output, "files")));
    implementations[directory] = await collectFrameworkFacts(commit, base, directory);
  }

  const facts = {
    pullRequest: {
      number: pullRequest.number,
      url: pullRequest.url,
      title: pullRequest.title,
      state: pullRequest.state,
      author: pullRequest.author.login,
      commit,
      base,
    },
    check: getCheckResult(commit),
    skippedFiles,
    implementations,
  };
  fs.writeFileSync(path.join(output, "facts.json"), JSON.stringify(facts, null, 2) + "\n");
  console.log(`Created ${output} for ${directories.length} implementation(s), commit ${commit}`);
}
