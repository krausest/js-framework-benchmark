// @ts-check
import AdmZip from "adm-zip";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import path from "node:path";
import { validateLockfileUrls } from "./helpers/lockfile-validation.js";

/*
Commits the package-lock.json created by the workflow pr-check.yml to the branch of the pull request.

The pull request and the created file are untrusted: Neither npm nor any code of the pull request is executed. The commit
is created without touching the working directory and contains nothing but the package-lock.json files.
*/

const PR_CHECK = ".github/workflows/pr-check.yml";
const ARTIFACT_NAME = /^package-lock-(keyed|non-keyed)__([A-Za-z0-9_][A-Za-z0-9_.-]*)$/;
const MAX_LOCKFILE_SIZE = 20 * 1024 * 1024;
const BOT = { name: "github-actions[bot]", email: "41898282+github-actions[bot]@users.noreply.github.com" };

const inWorkflow = process.env.GITHUB_ACTIONS === "true";

/**
 * @param {string} command
 * @param {string[]} args
 * @param {import("node:child_process").ExecFileSyncOptions} [options]
 * @returns {Buffer}
 */
function run(command, args, options) {
  return /** @type {Buffer} */ (execFileSync(command, args, { maxBuffer: 256 * 1024 * 1024, ...options }));
}

/**
 * @param {string[]} args
 * @param {import("node:child_process").ExecFileSyncOptions} [options]
 * @returns {string}
 */
function git(args, options) {
  return run("git", args, options).toString("utf8").trim();
}

/**
 * @param {string} url - relative to the repository
 * @returns {any}
 */
function api(url) {
  return JSON.parse(run("gh", ["api", `repos/{owner}/{repo}/${url}`]).toString("utf8"));
}

/**
 * @param {string} commit
 * @returns {{ id: number, framework: string }[]} the lockfiles created by the latest check of the commit
 */
function findCreatedLockfiles(commit) {
  const check = api(`actions/runs?event=pull_request&head_sha=${commit}&per_page=100`).workflow_runs.find(
    (/** @type {any} */ workflowRun) => workflowRun.path === PR_CHECK
  );
  // Runs that wait for an approval are completed with the conclusion action_required
  if (!check || check.conclusion === "action_required") {
    throw new Error(`The latest commit ${commit} hasn't been checked yet. Approve the check first.`);
  }
  if (check.status !== "completed") throw new Error(`The check is still running: ${check.html_url}`);

  const lockfiles = [];
  for (const artifact of api(`actions/runs/${check.id}/artifacts?per_page=100`).artifacts) {
    const match = ARTIFACT_NAME.exec(artifact.name);
    if (!match) continue;
    if (artifact.expired) throw new Error(`${artifact.name} has expired. Repeat the check: ${check.html_url}`);
    lockfiles.push({ id: artifact.id, framework: `${match[1]}/${match[2]}` });
  }
  if (lockfiles.length === 0) throw new Error(`The check created no package-lock.json: ${check.html_url}`);
  return lockfiles;
}

/**
 * @param {number} id - of the artifact
 * @param {string} directory - existing directory the file is written to
 * @returns {string} path of the file
 */
function downloadLockfile(id, directory) {
  const entry = new AdmZip(run("gh", ["api", `repos/{owner}/{repo}/actions/artifacts/${id}/zip`])).getEntry(
    "package-lock.json"
  );
  if (!entry) throw new Error("The artifact contains no package-lock.json");
  if (entry.header.size > MAX_LOCKFILE_SIZE) throw new Error("The created package-lock.json is too large");

  const file = path.join(directory, "package-lock.json");
  fs.writeFileSync(file, entry.getData());
  const lockfile = JSON.parse(fs.readFileSync(file, "utf8"));
  if (typeof lockfile?.packages !== "object" || lockfile.packages === null) {
    throw new Error("The created package-lock.json contains no packages");
  }
  const { valid, violations } = validateLockfileUrls(directory);
  if (!valid)
    throw new Error(`The created package-lock.json refers to other registries: ${JSON.stringify(violations[0])}`);
  return file;
}

/**
 * @param {string} commit - latest commit of the pull request
 * @param {{ id: number, framework: string }[]} lockfiles
 * @param {string} tempDirectory
 * @returns {string | null} the new commit or null if all files are already up to date
 */
function createCommit(commit, lockfiles, tempDirectory) {
  // A separate index, such that the working directory and its index aren't changed
  const env = { ...process.env, GIT_INDEX_FILE: path.join(tempDirectory, "index") };
  git(["read-tree", commit], { env });

  const changed = [];
  for (const { id, framework } of lockfiles) {
    const directory = `frameworks/${framework}`;
    if (!git(["ls-tree", "--name-only", commit, "--", `${directory}/package.json`])) {
      throw new Error(`The pull request contains no ${directory}/package.json`);
    }
    const file = downloadLockfile(id, fs.mkdtempSync(path.join(tempDirectory, "lockfile-")));
    const object = git(["hash-object", "-w", "--no-filters", file]);
    const target = `${directory}/package-lock.json`;
    if (git(["ls-tree", "--format=%(objectname)", commit, "--", target]) === object) continue;
    git(["update-index", "--add", "--cacheinfo", `100644,${object},${target}`], { env });
    changed.push(framework);
    console.log(`  ${target}`);
  }
  if (changed.length === 0) return null;

  // The workflow uses a partial clone, which would download all missing files without --missing-ok
  const tree = git(["write-tree", "--missing-ok"], { env });
  const identity = inWorkflow
    ? {
        GIT_AUTHOR_NAME: BOT.name,
        GIT_AUTHOR_EMAIL: BOT.email,
        GIT_COMMITTER_NAME: BOT.name,
        GIT_COMMITTER_EMAIL: BOT.email,
      }
    : {};
  const message = `Update package-lock.json of ${changed.join(", ")}`;
  return git(["commit-tree", tree, "-p", commit, "-m", message], { env: { ...process.env, ...identity } });
}

/**
 * @param {string} repository - e.g. "krausest/js-framework-benchmark"
 * @param {string} branch
 * @param {string} commit
 * @param {boolean} dryRun
 */
function push(repository, branch, commit, dryRun) {
  // Without a leading + git rejects the push if the branch was changed in the meantime
  const args = ["push", ...(dryRun ? ["--dry-run"] : [])];
  const refspec = `${commit}:refs/heads/${branch}`;
  // gh passes the token in GH_TOKEN to git
  const credentials = ["-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential"];
  const command = inWorkflow
    ? [...credentials, ...args, `https://github.com/${repository}.git`, refspec]
    : [...args, `git@github.com:${repository}.git`, refspec];
  try {
    run("git", command, { stdio: "inherit" });
  } catch {
    throw new Error(
      `The push to ${repository} failed, see the message of git above. ` +
        "Either the branch has newer commits or the access to the repository was denied."
    );
  }
}

/**
 * @param {string} number - of the pull request
 * @param {boolean} dryRun
 */
function commitLockfiles(number, dryRun) {
  if (!/^\d+$/.test(number)) throw new Error(`Invalid pull request number ${JSON.stringify(number)}`);

  const pullRequest = api(`pulls/${number}`);
  const { head, base } = pullRequest;
  if (pullRequest.state !== "open") throw new Error(`#${number} isn't open`);
  if (!head.repo) throw new Error(`The repository of #${number} was deleted`);
  const isFork = head.repo.full_name !== base.repo.full_name;
  if (isFork && !pullRequest.maintainer_can_modify) {
    throw new Error(
      `#${number} doesn't allow edits by maintainers, which is never possible for forks owned by organizations. ` +
        "The contributor must commit the package-lock.json attached to the check."
    );
  }

  const lockfiles = findCreatedLockfiles(head.sha);
  git(["fetch", "--quiet", "--no-tags", "--no-write-fetch-head", "origin", `refs/pull/${number}/head`]);

  const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "fix-lockfile-"));
  try {
    console.log(`#${number}: ${head.repo.full_name}, branch ${JSON.stringify(head.ref)}`);
    const commit = createCommit(head.sha, lockfiles, tempDirectory);
    if (!commit) {
      console.log("The pull request already contains these files.");
      return;
    }
    push(head.repo.full_name, head.ref, commit, dryRun);
    console.log(
      dryRun ? "Nothing was pushed (--dry-run)." : `Pushed ${commit}. Approve the new check if it's waiting.`
    );
  } finally {
    fs.rmSync(tempDirectory, { recursive: true, force: true });
  }
}

/**
 * Commits the package-lock.json created by the check of a pull request to its branch.
 * @param {string} number - of the pull request
 * @param {Object} options
 * @param {boolean} [options.dryRun] - do everything except pushing the commit
 */
export function fixLockfile(number, { dryRun = false }) {
  try {
    commitLockfiles(number, dryRun);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`${inWorkflow ? "::error::" : "ERROR: "}${message}`);
    process.exitCode = 1;
  }
}
