# How build.zip is created

`build.zip` contains the build output of all frameworks. It's attached to the release
[build-current](https://github.com/krausest/js-framework-benchmark/releases/tag/build-current) and updated incrementally
by GitHub workflows. There's never a need to rebuild all frameworks.

## Pull requests: `.github/workflows/pr-check.yml`

Builds and checks each changed framework in a job of its own with `npm run rebuild-ci`. The jobs execute untrusted code,
so they have neither secrets nor write permissions.

The check fails without building anything if a pull request changes both frameworks (`frameworks/`, `broken-frameworks/`
or `retired/`) and infrastructure (all other files). If it only changes infrastructure, a warning is shown and
`keyed/vanillajs` is built if the change could affect the builds.

Whether the check starts automatically or waits for an approval depends on the repository setting "Approval for running
fork pull request workflows from contributors" (Settings → Actions → General).

If `package-lock.json` is missing, doesn't match `package.json` or refers to another registry the check creates a new one
and builds with it. The check fails nevertheless, because the file must be committed before merging. It's attached to the
run as `package-lock-<type>__<name>`.

Instead of waiting for the contributor you can commit that file to the pull request, either with your own git access or
with the workflow `.github/workflows/fix-lockfile.yml`. `--dry-run` or `-f dry-run=true` only test it:

```
node cli.js fix-lockfile 2199
gh workflow run fix-lockfile.yml -f number=2199
```

This is only possible if the pull request allows edits by maintainers, which GitHub doesn't offer for forks owned by
organizations. A new check starts afterwards, which may have to be approved.

## Review: `.github/workflows/review.yml`

Copilot reviews a pull request with the skill `.agents/skills/review-pr` and posts the report as a comment. Later reviews
update that comment. Each review is billed to the Copilot plan of the repository owner.

It starts when `pr-check.yml` has succeeded. Pull requests that change no frameworks and commits that have already been
reviewed are skipped. It can also be started manually, e.g. to review a pull request whose check failed or is waiting for
an approval, or to repeat a review:

```
gh workflow run review.yml -f number=2199
```

`node cli.js review-context` collects the changes, a comparison of the lockfiles and the metadata of npm and the source
repositories. Copilot can only read these files. No code of the pull request is executed. Nevertheless a pull request can
contain text that influences the model, so the report doesn't replace your own decision.

## Master: `.github/workflows/build.yml`

1. `plan` compares the git tree hash of each framework with `build-manifest.json` in the previous `build.zip`.
2. `build` rebuilds and checks the outdated frameworks, one job for each.
3. `publish` replaces them in `build.zip` and updates the release. All other frameworks are copied unchanged.

If a build fails, `build.zip` keeps the previous build of that framework, the release notes list it as outdated and the
run is marked as failed. It's repeated when the framework changes or when it's requested explicitly.

The workflow can be started manually, e.g. to repeat a failed build:

```
gh workflow run build.yml -f frameworks="keyed/vue keyed/bau"
```

`frameworks=all` rebuilds everything, `publish=false` only tests the build without updating the release.

If `build.zip` is missing in the release the workflow fails on purpose. Each run keeps a copy for 30 days as the artifact
`full-build-zip`, which can be uploaded again with `gh release upload build-current build.zip`.

## Incremental benchmark runs

`node cli.js prepare-incremental` prepares the benchmark of all frameworks that were added or changed since the last run,
i.e. since the last commit that changed `webdriver-ts/results.json`. It downloads `build.zip` from the release, replaces
the local builds of these frameworks and prints the command for the benchmark. `keyed/vanillajs` is always included as a
reference.

Commit the results before merging other pull requests. Frameworks that are merged between the run and that commit would be
missing in the next run. If `results.json` was changed without a run, pass the commit of the last run with `--base`.

## Commands

| Command                                                        | Description                                                  |
| -------------------------------------------------------------- | ------------------------------------------------------------ |
| `node cli.js changed-frameworks`                               | Lists the frameworks to build                                |
| `node cli.js ensure-lockfile keyed/vue`                        | Creates `package-lock.json` if `npm ci` can't use it         |
| `node cli.js fix-lockfile 2199`                                | Commits the `package-lock.json` of the check to the PR       |
| `node cli.js zip --framework keyed/vue --output framework.zip` | Zips the build output of one framework                       |
| `node cli.js merge-zip`                                        | Replaces frameworks in `build.zip`                           |
| `node cli.js init-manifest`                                    | One-time migration of a `build.zip` created by `npm run zip` |
| `node cli.js prepare-incremental`                              | Prepares the next incremental benchmark run                  |
| `node cli.js review-context 2199 --output review`              | Collects the data for the review of a pull request           |
| `node cli.js review-comment`                                   | Creates the comment from the report of Copilot               |

## Requirements of the frameworks

The workflows use the node version from `.nvmrc`, Bun 1.5.0, Java 21 and Chrome on `ubuntu-24.04`. All other tools must
be npm dependencies of the framework. `keyed/elm` doesn't fulfill that yet: it needs `elm-tooling`.
