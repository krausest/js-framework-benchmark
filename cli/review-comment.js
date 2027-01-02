// @ts-check
import * as fs from "node:fs";
import path from "node:path";

// Identifies the comment, such that later reviews update it
const MARKER = "<!-- copilot-review -->";
// The prompt in review.yml asks for this line, since the output can start with remarks about the progress
const REPORT_START = /^#+ Review report[ \t]*$/m;
// GitHub accepts 65536 characters
const MAX_LENGTH = 60_000;

/**
 * Creates the comment for the pull request. The report is untrusted, since the pull request can influence it.
 * @param {string} output - everything Copilot printed
 * @param {Object} options
 * @param {string} options.commit
 * @param {string} options.model
 * @param {string} options.runUrl
 */
export function formatReviewComment(output, { commit, model, runUrl }) {
  const start = REPORT_START.exec(output);
  let report = (start ? output.slice(start.index + start[0].length) : output).trim();
  if (!report.includes("Verdict:")) throw new Error("The report contains no verdict");

  // Prevents that the report notifies somebody, embeds images or hides text
  report = report
    .replace(/@(?=[a-z0-9])/gi, "@\u200B")
    .replaceAll("![", "!\u200B[")
    .replace(/<(?=[a-z!/?])/gi, "<\u200B");
  if (report.length > MAX_LENGTH) report = `${report.slice(0, MAX_LENGTH)}\n\n(truncated)`;

  // review.yml searches the second paragraph for the commit
  return `${MARKER}
## Review by Copilot

Created automatically by [this run](${runUrl}) with ${model} for commit ${commit}. It may contain errors and doesn't replace the decision of the maintainer.

${report}
`;
}

/**
 * @param {string} report - file with the output of Copilot
 * @param {Object} options
 * @param {string} options.context - directory created by review-context
 * @param {string} options.model
 * @param {string} options.runUrl
 * @param {string} options.output
 */
export function createReviewComment(report, { context, model, runUrl, output }) {
  const { commit } = JSON.parse(fs.readFileSync(path.join(context, "facts.json"), "utf8")).pullRequest;
  fs.writeFileSync(output, formatReviewComment(fs.readFileSync(report, "utf8"), { commit, model, runUrl }));
}
