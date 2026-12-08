# Contributing to Standard

Talk is as welcome as code. Open an issue to question a principle, a design decision or anything in this file.

Read the Principles page of the [documentation site](https://nmnmcc.github.io/standard/) first. We judge contributions by it and by the rules in this file.

## Language: Basic English

All English that the project itself puts out is in [Basic English](https://en.wikipedia.org/wiki/Basic_English): the README files, the documentation site, this file, error messages, comments in the code, commit messages, change files, release notes and the GitHub templates. Basic English uses short sentences and a small number of common words, so it is easy to read for people whose first language is not English, and it goes well through machine translation. Names of things (Effect, TypeScript, Swiss Style) and words for things that have no simpler name stay as they are.

For your issues, pull requests and comments, we suggest Basic English, but it is not a rule. Writing in Chinese is also good. When your pull request changes text that the project puts out, the maintainers may make changes to the wording before it is merged.

## Development environment

**We suggest [devenv](https://devenv.sh) with [direnv](https://direnv.net). This is a suggestion, not a rule.** Any setup works; only CI says if a change is accepted.

The repository gives its environment in `devenv.nix`: Node.js, pnpm, git, the GitHub command line and Knope. Going into the shell installs the dependencies from the lockfile.

```sh
# once: install Nix, devenv and direnv, then in the repository:
direnv allow
```

Without direnv, use `devenv shell`. Without Nix, install [Node.js](https://nodejs.org) 24 or later and [pnpm](https://pnpm.io), then run `pnpm install`. For change files and releases you also need [Knope](https://knope.tech).

## Workspace layout

```
packages/
  standard        @nmnmcc/standard: the library. The only package that goes to npm
  standard-docs   the documentation site, written with the library and nothing else
examples/         whole pages and apps written with the library
```

The source layout of the library and the rules between its stylesheets are in [`packages/standard/README.md`](packages/standard/README.md).

## Before opening a pull request

CI runs every step in Nix, with the same `devenv.nix`. So what passes in the devenv shell passes in CI:

```sh
treefmt      # format every file (TypeScript, CSS, Markdown, JSON, YAML, TOML, Nix)
pnpm check   # types, with the cases that must fail to compile
pnpm test    # the tests
pnpm build   # the library, the documentation site and the examples
```

The formatters are in `devenv.nix` (through treefmt-nix), and the settings of Prettier are in `.prettierrc.json`. Going into the shell does not change files; run `treefmt` yourself. Without Nix, run Prettier with those settings; CI does the formatting check.

A change that users will see is also shown on the documentation site (`packages/standard-docs`). Every new dependency needs a reason in the pull request. The library itself has `effect` as its only peer dependency and no other dependency at run time.

Standard works in Safari 18.2, Chrome and Edge 131, and Firefox 147, and in every later version. In each, a page does all it does in the newest version of the same browser. The list is in `packages/standard/browsers.ts`, and `pnpm test` checks the stylesheets against it with MDN's browser-compat-data. When it says a stylesheet uses something that came later, give that a fallback in `@supports not (…)`, or, if it is only a finishing touch, put it on the list of finishing touches there. What a script uses is not checked: look for it before using it. The oldest versions only go up in a breaking change. How the check works is in [`packages/standard/README.md`](packages/standard/README.md#browsers).

## How changes get in

`main` is the only long-lived branch. Nobody, not even a maintainer, pushes to it directly: every change comes in through a pull request.

1. Make a branch from `main` in your fork (or in this repository, if you are a maintainer).
2. Make your commits. If users of the package will see the change, make a change file (see below).
3. Open a pull request into `main`. GitHub asks the code owners for a review.
4. A pull request may be merged when the `ci` check is green and every comment thread is resolved. It is merged with "Squash and merge": `main` gets one commit for each pull request, with the title of the pull request as its first line. The branch is deleted after the merge.

The title of a pull request is a short order that says what the change does, for example "Remove the hover state from Button".

The `ci` check is green when `check` (formatting, types, tests, build and pack) passes in [`.github/workflows/ci.yml`](.github/workflows/ci.yml). A pull request that changes the packages or the examples also makes the documentation site as a test. After a merge into `main`, the site goes to <https://nmnmcc.github.io/standard/>.

Dependabot opens pull requests for dependency updates: every week for GitHub Actions, and every month for npm. They go through the same checks.

## Changes and releases

We keep the changelog with [Knope](https://knope.tech). Knope is in the devenv shell.

### Change files

Every pull request with a change that users of `@nmnmcc/standard` will see also gives a change file in `.changeset/`. Make one with:

```sh
knope document-change
```

Knope asks for the type of change and a short summary:

- `major`: a breaking change, for example a builder that is no longer there, or an option with a new meaning. Before 1.0, this gives a new minor version (0.4.0 to 0.5.0).
- `minor`: a new feature. Before 1.0, this gives a new patch version (0.4.0 to 0.4.1).
- `patch`: a fix.

The summary is the heading of the change. Under it, you may say more in a few short paragraphs, for users, not for developers. Write it in Basic English. Commit the file with the rest of the pull request. Changes that users will not see, such as tests, refactoring, CI, the documentation site or the examples, do not need a change file.

Do not make changes to `CHANGELOG.md` or to the version in `packages/standard/package.json` by hand. Knope does that at release time.

### Making a release

A maintainer makes a release from an up-to-date `main` with no uncommitted changes:

```sh
knope prepare-release
```

Knope works out the new version from the change files. It puts that version in `packages/standard/package.json`, puts the change files into `CHANGELOG.md` under the new version, and deletes them. Then [`scripts/release-pr.sh`](scripts/release-pr.sh) makes the branch `release/v<version>` with one commit, and opens a pull request.

After that pull request is merged, the [Release workflow](.github/workflows/release.yml) runs on `main`. If the version in `packages/standard/package.json` has no tag, it runs the checks and the tests, builds and packs the library, and puts it on npm. Then `knope release` makes the tag `v<version>` and the GitHub release with the notes from `CHANGELOG.md`.

npm trusts the Release workflow through [trusted publishing](https://docs.npmjs.com/trusted-publishers), so the repository keeps no npm token, and every version on npm has a provenance statement that says which commit and which workflow run made it. Nobody puts a version on npm by hand.

To run the workflow again after it stopped half way, start it by hand on `main`. A version that is already on npm is not sent again.

## Licensing

Standard is under the [MIT licence](LICENSE). When you contribute, you agree that your contribution is under the same licence. You keep the copyright to your work.
