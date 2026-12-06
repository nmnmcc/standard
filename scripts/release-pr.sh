#!/usr/bin/env bash
# Open a release pull request. `knope prepare-release` runs this.
#
# Knope has already put the new version into packages/standard/package.json
# and the change files into CHANGELOG.md. This script puts those changes into
# one commit on the branch release/v<version>, sends it to GitHub and opens a
# pull request into main. When the pull request is merged, the Release
# workflow puts the package on npm and makes the tag and the GitHub release.

set -euo pipefail

version=${1:?Give the new version, as Knope does.}
branch="release/v$version"
title="Release $version"

cd "$(git rev-parse --show-toplevel)"

# The part of CHANGELOG.md for this version, without its heading.
notes=$(awk -v version="$version" '
  /^## / { if (inside) exit; inside = ($2 == version); next }
  inside { print }
' CHANGELOG.md)

# Knope does not write the files the way the formatters do.
treefmt packages/standard/package.json CHANGELOG.md

git switch --create "$branch"
git add --all packages/standard/package.json CHANGELOG.md .changeset
git commit --message "$title"
git push --set-upstream origin "$branch"
gh pr create --base main --title "$title" --body "When this is merged, the Release workflow puts @nmnmcc/standard $version on npm and makes the tag v$version and the GitHub release, with these notes:

$notes"
