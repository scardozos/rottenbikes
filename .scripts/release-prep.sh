#!/usr/bin/env bash
# Shows what the next release would contain, then optionally starts it.
#
# Usage: .scripts/release-prep.sh [env...]
#   env  dev and/or prd, passed on to release.sh; default: dev prd
#
# It prints the latest vX.Y.Z tag in main's history and the commits since it,
# asks whether the next version is a patch, minor or major bump, and, if you
# confirm, runs .scripts/release.sh with that version.
set -euo pipefail

die() { printf "Error: %b\n" "$*" >&2; exit 1; }
bold() { printf '\033[1m%s\033[0m\n' "$*"; }

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"

for env in "$@"; do
  [[ "$env" == dev || "$env" == prd ]] || die "unknown env '$env' (use dev or prd)"
done

# Compare against origin/main when we can reach it: that's what gets released.
if git fetch --quiet --tags origin 2>/dev/null; then
  REF=origin/main
else
  echo "Warning: couldn't fetch from origin; using local main and local tags." >&2
  REF=main
fi
if [ "$(git rev-parse main)" != "$(git rev-parse "$REF")" ]; then
  echo "Warning: local main differs from $REF (release.sh needs them in sync)." >&2
fi

LATEST="$(git tag --merged "$REF" --list 'v[0-9]*.[0-9]*.[0-9]*' --sort=-v:refname | head -1)"
[ -n "$LATEST" ] || die "no vX.Y.Z tag found in the history of $REF"

bold "Latest version on $REF: $LATEST ($(git log -1 --format='%cs' "$LATEST"))"
echo

COMMITS="$(git log --no-merges --format='%h %s (%an, %cs)' "$LATEST..$REF")"
if [ -z "$COMMITS" ]; then
  echo "No commits since $LATEST: nothing to release."
  exit 0
fi
bold "Commits that would go into the next version ($(wc -l <<<"$COMMITS" | tr -d ' ')):"
echo "$COMMITS"
echo

IFS=. read -r MAJOR MINOR PATCH <<<"${LATEST#v}"
PATCH_V="$MAJOR.$MINOR.$((PATCH + 1))"
MINOR_V="$MAJOR.$((MINOR + 1)).0"
MAJOR_V="$((MAJOR + 1)).0.0"

read -r -p "Proceed with the next release? [y/N] " reply
[[ "$reply" =~ ^[Yy]$ ]] || { echo "Not releasing."; exit 0; }

echo "Which bump?"
echo "  1) patch  -> $PATCH_V"
echo "  2) minor  -> $MINOR_V"
echo "  3) major  -> $MAJOR_V"
read -r -p "Choose [1-3]: " choice
case "$choice" in
  1|patch) NEXT="$PATCH_V" ;;
  2|minor) NEXT="$MINOR_V" ;;
  3|major) NEXT="$MAJOR_V" ;;
  *) die "unknown choice '$choice'" ;;
esac

ENVS=("$@")
[ ${#ENVS[@]} -eq 0 ] && ENVS=(dev prd)
read -r -p "Release v$NEXT to ${ENVS[*]}? [y/N] " reply
[[ "$reply" =~ ^[Yy]$ ]] || { echo "Not releasing."; exit 0; }

exec "$APP_DIR/.scripts/release.sh" "$NEXT" "${ENVS[@]}"
