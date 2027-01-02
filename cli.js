// @ts-check
import { program } from "commander";

import {
  updateFrameworks,
  cleanFrameworkDirectories,
  configureStyles,
  copyProjectToDist,
  createFrameworkZipArchive,
  updateFrameworkLockfiles,
  rebuildAllFrameworks,
  rebuildSingleFramework,
  checkStatus,
  ensureLockfile,
  fixLockfile,
  printChangedFrameworks,
  mergeZip,
  initManifest,
  prepareIncremental,
  createReviewContext,
  createReviewComment,
} from "./cli/index.js";
import { updateOneFramework } from "./cli/update-frameworks.js";

program
  .command("zip")
  .description("Create a zip archive of frameworks")
  .option("--framework <framework>", "zip only this framework, e.g. keyed/vue")
  .option("--output <file>", "", "build.zip")
  .action((options) => {
    createFrameworkZipArchive(options);
  });

program.command("copy").description("Copy project to dist directory").action(copyProjectToDist);

program
  .command("update-frameworks")
  .option("--type [types...]", "", ["keyed", "non-keyed"])
  .description("Update implementations in the frameworks directory")
  .action((options) => {
    updateFrameworks(options);
  });

  program
  .command("update-one-framework")
  .arguments("<frameworks>")
  .description("Update implementation in the frameworks directory")
  .action((framework) => {
    let [type, name] = framework.split("/");
    if (!["keyed","non-keyed"].includes(type)) throw new Error("Invalid framework name. Must be something like keyed/vue");
    updateOneFramework({type,name, debug: true});
  });


program
  .command("cleanup")
  .description(
    "Clean all framework directories of package-lock.json, yarn-lock and the elm-stuff, node-modules, bower-components and dist directories"
  )
  .option("--frameworks-dir-path [string]", "", "frameworks")
  .option("--frameworks-types [types...]", "", ["keyed", "non-keyed"])
  .action((options) => {
    cleanFrameworkDirectories(options);
  });

program
  .command("update-lockfiles")
  .description("Update lockfiles for all frameworks in the frameworks directory")
  .option("--frameworks-dir-path [string]", "", "frameworks")
  .option("--frameworks-types [types...]", "", ["keyed", "non-keyed"])
  .option("--latest-lockfile-version [number]", "", "3")
  .action((options) => {
    updateFrameworkLockfiles(options);
  });

program
  .command("configure-styles")
  .description("Configure CSS styles for all frameworks in the frameworks directory")
  .option("--bootstrap [boolean]", "", false)
  .option("--minimal [boolean]", "", false)
  .action(async (options) => {
    await configureStyles(options);
  });

program
  .command("rebuild-all")
  .option("--type [types...]", "", ["keyed", "non-keyed"])
  .option("--ci [boolean]", "", false)
  .option("--restart-with-framework [string]", "", "")
  .action((options) => {
    rebuildAllFrameworks({ type: options.type, restartWithFramework: options.restartWithFramework, useCi: options.ci });
  });

program
  .command("rebuild-single")
  .option("-f, --frameworks [frameworks...]", "", [])
  .option("--ci [boolean]", "", false)
  .action((options) => {
    rebuildSingleFramework(options);
  });

program
  .command("check-status")
  .description("Generate status.csv with GitHub repository stats for all frameworks")
  .option("--type [types...]", "", ["keyed", "non-keyed"])
  .option("-o, --output [string]", "", "status.csv")
  .action(async (options) => {
    await checkStatus({ types: options.type, output: options.output });
  });

program
  .command("ensure-lockfile")
  .argument("<framework>", "e.g. keyed/vue")
  .description("Create package-lock.json if it's missing or can't be used by npm ci")
  .action(ensureLockfile);

program
  .command("fix-lockfile")
  .argument("<number>", "number of the pull request")
  .description("Commit the package-lock.json created by the check of a pull request to its branch")
  .option("--dry-run", "do everything except pushing the commit")
  .action(fixLockfile);

program
  .command("changed-frameworks")
  .description("Print the frameworks that must be built as a JSON array")
  .option("--ref <ref>", "", "HEAD")
  .option("--base <ref>", "frameworks that differ from this commit")
  .option("--build-zip <file>", "frameworks that are outdated in this build.zip")
  .option("--frameworks <frameworks>", 'explicit list or "all"')
  .action(printChangedFrameworks);

program
  .command("merge-zip")
  .description("Update build.zip with the results of the build jobs")
  .requiredOption("--build-zip <file>", "previous build.zip")
  .requiredOption("--output <file>")
  .option("--ref <ref>", "", "HEAD")
  .option("--parts <dir>", "directory with the artifacts of the build jobs")
  .option("--planned <json>", "JSON array of the frameworks that should have been built", "[]")
  .option("--notes <file>", "write release notes to this file")
  .action(mergeZip);

program
  .command("init-manifest")
  .description("Add the manifest to a build.zip created by the zip command (one-time migration)")
  .requiredOption("--build-zip <file>")
  .requiredOption("--output <file>")
  .option("--ref <ref>", "", "HEAD")
  .action(initManifest);

program
  .command("prepare-incremental")
  .description("Prepare the benchmark of all frameworks that were added or changed since the last benchmark run")
  .option("--base <ref>", "commit of the last run (default: last commit that changed webdriver-ts/results.json)")
  .option("--build-zip <file>", "use this file instead of downloading it from the release")
  .option("--list", "print only the command, don't download the builds")
  .option("--skip-outdated", "leave out frameworks without a current build instead of failing")
  .action(prepareIncremental);

program
  .command("review-context")
  .argument("<number>", "number of the pull request")
  .description("Collect everything needed to review a pull request with the skill review-pr. Executes no code from it")
  .requiredOption("--output <dir>", "directory that will be created")
  .action(createReviewContext);

program
  .command("review-comment")
  .argument("<report>", "file with the output of Copilot")
  .description("Create the comment for a pull request from the report of Copilot")
  .requiredOption("--context <dir>", "directory created by review-context")
  .requiredOption("--model <name>", "model that created the report")
  .requiredOption("--run-url <url>", "URL of the workflow run")
  .requiredOption("--output <file>", "file that will be written")
  .action(createReviewComment);

program.parse();
