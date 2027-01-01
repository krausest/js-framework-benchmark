// @ts-check
import AdmZip from "adm-zip";
import * as fs from "node:fs";
import path from "node:path";

const frameworksTypes = ["keyed", "non-keyed"];

/**
 * Returns the files and directories declared in js-framework-benchmark.includeInBuild.
 * @param {any} packageJSON - parsed package.json of the framework
 * @returns {string[]} paths relative to the framework directory
 */
export function getIncludeInBuildEntries(packageJSON) {
  const includeInBuild = packageJSON?.["js-framework-benchmark"]?.includeInBuild;
  if (!includeInBuild) return [];

  return includeInBuild.split(":").filter((/** @type {string} */ entry) => {
    if (entry.includes("..") || path.isAbsolute(entry)) {
      console.warn(`Skipping unsafe includeInBuild entry "${entry}"`);
      return false;
    }
    return entry !== "";
  });
}

/**
 * Adds a directory to the zip archive, if it exists.
 * @param {AdmZip} zip
 * @param {string} sourcePath
 * @param {string} zipPath
 */
function addLocalFolderIfExists(zip, sourcePath, zipPath) {
  if (fs.existsSync(sourcePath)) {
    zip.addLocalFolder(sourcePath, zipPath);
  }
}

/**
 * Adds a file to the zip archive, if it exists.
 * @param {AdmZip} zip
 * @param {string} sourcePath
 * @param {string} zipPath
 */
function addLocalFileIfExists(zip, sourcePath, zipPath) {
  if (fs.existsSync(sourcePath)) {
    zip.addLocalFile(sourcePath, zipPath);
  }
}

/**
 * Adds frameworks to the zip archive.
 * Default: includes dist/ and package-lock.json.
 * Extra paths are declared in the framework's package.json under
 * js-framework-benchmark.includeInBuild as a colon-separated list of
 * relative file or directory paths.
 * @param {AdmZip} zip
 * @param {string} frameworkType
 * @param {string} frameworkDir
 * @param {string} frameworkName
 */
function addFrameworksToZip(zip, frameworkType, frameworkDir, frameworkName) {
  const zipFrameworkPath = path.join("frameworks", frameworkType, frameworkName);

  addLocalFileIfExists(zip, `${frameworkDir}/package-lock.json`, zipFrameworkPath);
  addLocalFolderIfExists(zip, `${frameworkDir}/dist`, `${zipFrameworkPath}/dist`);

  const pkgPath = `${frameworkDir}/package.json`;
  if (!fs.existsSync(pkgPath)) return;

  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
  for (const entry of getIncludeInBuildEntries(pkg)) {
    const fullPath = `${frameworkDir}/${entry}`;
    const zipEntry = `${zipFrameworkPath}/${entry}`;
    if (!fs.existsSync(fullPath)) continue;
    if (fs.statSync(fullPath).isDirectory()) {
      zip.addLocalFolder(fullPath, zipEntry);
    } else {
      zip.addLocalFile(fullPath, path.dirname(zipEntry));
    }
  }
}

/**
 * Creates a zip archive of all frameworks or of a single one.
 * @param {Object} [options]
 * @param {string} [options.framework] - e.g. "keyed/vue". All frameworks if omitted.
 * @param {string} [options.output]
 */
export function createFrameworkZipArchive({ framework, output = "build.zip" } = {}) {
  console.log("Create a zip archive of frameworks");

  const zip = new AdmZip();

  for (const frameworkType of frameworksTypes) {
    const frameworkTypeDirPath = path.resolve("frameworks", frameworkType);
    if (!fs.existsSync(frameworkTypeDirPath)) continue;
    const frameworkNames = fs
      .readdirSync(frameworkTypeDirPath)
      .filter((name) => !framework || framework === `${frameworkType}/${name}`);

    for (const frameworkName of frameworkNames) {
      const frameworkPath = path.resolve(frameworkTypeDirPath, frameworkName);
      console.log("zipping", frameworkPath);

      addFrameworksToZip(zip, frameworkType, frameworkPath, frameworkName);
    }
  }

  if (framework && zip.getEntryCount() === 0) {
    console.log(`ERROR: nothing to zip for ${framework}`);
    process.exit(1);
  }

  zip.writeZip(output);
}
