# Notes for coding agents

This file is for AI coding agents working on Standard. `CLAUDE.md` is a link to it. People should read [CONTRIBUTING.md](CONTRIBUTING.md). Everything here except "Worktrees" comes from it, and CONTRIBUTING.md is right when the two are different.

## Language

- All English that the project puts out is in **Basic English**: README files, the documentation site, CONTRIBUTING, error messages, code comments, commit messages, pull requests, change files and release notes. Use short sentences and common words. Names of things (Effect, TypeScript, Swiss Style) stay as they are.

## Commands

The devenv shell (`direnv allow`, or `devenv shell -- <command>`) has every tool.

| Command                               | What it does                                          |
| ------------------------------------- | ----------------------------------------------------- |
| `treefmt`                             | Formats every file. Run it before every commit.       |
| `pnpm check`                          | Types, with the cases that must fail to compile.      |
| `pnpm test`                           | The tests.                                            |
| `pnpm build`                          | The library, the documentation site and the examples. |
| `pnpm dev`                            | Shows the documentation site.                         |
| `pnpm --filter @nmnmcc/standard test` | Tests for the library only, while working.            |
| `knope document-change`               | Makes a change file in `.changeset/`.                 |

`knope document-change` asks questions. When there is no terminal to answer them, write the file by hand: `.changeset/<summary_in_snake_case>.md`, with `default: major`, `minor` or `patch` between two `---` lines, then `# <Summary>`, then the text for users.

## Worktrees

The main folder (the repository root) always stays on `main`. Never switch its branch, and do not make commits there. Someone else may be working in it.

For every piece of work, make a worktree in `.worktrees/` from an up-to-date `main`, and do all the work, the commits and the push there:

```sh
git fetch origin
git worktree add -b <branch> .worktrees/<name> origin/main
```

The `<name>` of the folder says in full what the work is, for example `.worktrees/remove-the-hover-state-from-button`, not `.worktrees/fix`. `.worktrees/` is in `.gitignore`. Run `pnpm install` in a new worktree.

When the work is done (the pull request is merged or closed, or the work is dropped), take the worktree away with `git worktree remove .worktrees/<name>`, then delete the local branch.

## How changes get in

- Never push to `main`; the branch rules do not let anyone do it. Make a branch, commit, push, and open a pull request into `main`. Pull requests are squashed when merged, so the title of the pull request becomes the commit message. Make it a short order, for example "Remove the hover state from Button".
- A pull request may be merged only when the `ci` check is green.
- For a change that users of `@nmnmcc/standard` will see, add a change file in `.changeset/` (the type is `major`, `minor` or `patch`). Never make changes to `CHANGELOG.md` or the version in `packages/standard/package.json` by hand: `knope prepare-release` does that at release time.
- Never run `npm publish`. The Release workflow puts a version on npm when a release pull request is merged. Only a maintainer starts a release (`knope prepare-release`).

## Rules for the code

- A change to the language or to a component keeps the principles on the Principles page of the documentation site (`packages/standard-docs/src/pages/language.ts`), or the pull request says which one it changes and why.
- The source of the library has no `any`, no type assertions, no non-null assertions (`!`) and no `@ts-ignore`. The only `as` is `as const`.
- Every component has its own folder with its builder and its stylesheet. A class is defined in only one stylesheet. The layout and these rules are in [`packages/standard/README.md`](packages/standard/README.md); the tests check them.
- The library has `effect` as its only peer dependency and no other dependency at run time. Every new dependency needs a reason in the pull request.
- A change that users will see is also shown on the documentation site (`packages/standard-docs`).
- Standard works in the browsers in `packages/standard/browsers.ts` (Safari 18.2, Chrome and Edge 131, Firefox 147), and does all it does in the newest version of each. `pnpm test` checks the stylesheets against that list. Something that came later needs a fallback in `@supports not (…)`, or must be a finishing touch on that list. A script looks for what it uses before using it. The oldest versions only go up in a breaking change.
