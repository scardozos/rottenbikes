#!/usr/bin/env bash
# Releases the current main as <version>: records it in VERSION, tags it, builds
# and pushes the images, and rolls it out with the infra repo's `ops deploy`.
#
# Usage: .scripts/release.sh [--yes] [--skip-tests] <version> [env...]
#   version  semver without the "v", e.g. 1.2.2 (the tag and images get v1.2.2)
#   env      dev and/or prd, in order; default: dev prd
#
# Examples:
#   .scripts/release.sh 1.2.2            # dev, then prd
#   .scripts/release.sh 1.2.2 prd        # prd only
#
# Safe to re-run with the same version after a failure: an existing tag on HEAD,
# images already on Docker Hub and an already-recorded release are reused.
#
# Steps:
#   1. checks: clean tree, on main, in sync with origin, infra repo present
#   2. tests (make test-go), unless --skip-tests
#   3. VERSION file -> commit "release vX.Y.Z", annotated tag vX.Y.Z, push both
#   4. build + push api-/ui-/migrate-vX.Y.Z (skipped if all three already exist)
#   5. per env: `ops deploy <env> --tag vX.Y.Z` (runs migrations, rolling update)
#   6. commits and pushes config/releases.yml in the infra repo
#
# INFRA_DIR overrides the infra repo location (default: ../rottenbikes-infra).
set -euo pipefail

ASSUME_YES=false
SKIP_TESTS=false
while [[ "${1:-}" == --* ]]; do
  case "$1" in
    --yes) ASSUME_YES=true ;;
    --skip-tests) SKIP_TESTS=true ;;
    *) echo "Unknown flag: $1"; exit 1 ;;
  esac
  shift
done

VERSION="${1:-}"
shift || true
ENVS=("$@")
[ ${#ENVS[@]} -eq 0 ] && ENVS=(dev prd)

usage() { sed -n '5,7p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }
die() { printf "Error: %b\n" "$*" >&2; exit 1; }
step() { printf '\n\033[1m==> %s\033[0m\n' "$*"; }
confirm() {
  $ASSUME_YES && return 0
  read -r -p "$1 [y/N] " reply
  [[ "$reply" =~ ^[Yy]$ ]] || die "aborted"
}

[ -n "$VERSION" ] || usage
VERSION="${VERSION#v}"
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "version must be X.Y.Z, got '$VERSION'"
TAG="v$VERSION"
for env in "${ENVS[@]}"; do
  [[ "$env" == dev || "$env" == prd ]] || die "unknown env '$env' (use dev or prd)"
done

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
INFRA_DIR="${INFRA_DIR:-$APP_DIR/../rottenbikes-infra}"
DOCKER_REPO="monorailisland/rottenbikes"
cd "$APP_DIR"

# --- 1. Checks ----------------------------------------------------------------
step "Checking the app and infra repos"
[ "$(git rev-parse --abbrev-ref HEAD)" == main ] || die "not on main"
[ -z "$(git status --porcelain)" ] || die "working tree not clean"
git fetch --quiet --tags origin
[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ] \
  || die "main is not in sync with origin/main (pull or push first)"

[ -d "$INFRA_DIR/.git" ] || die "infra repo not found at $INFRA_DIR (set INFRA_DIR)"
INFRA_DIR="$(cd "$INFRA_DIR" && pwd)"
# Only config/releases.yml may be dirty there: that's the file a deploy rewrites.
infra_dirty="$(git -C "$INFRA_DIR" status --porcelain | grep -v ' config/releases.yml$' || true)"
[ -z "$infra_dirty" ] || die "infra repo has uncommitted changes:\n$infra_dirty"
command -v uv >/dev/null || die "uv not installed (needed for the infra repo's ops CLI)"
command -v docker >/dev/null || die "docker not installed"

if git rev-parse -q --verify "refs/tags/$TAG" >/dev/null; then
  tag_commit="$(git rev-list -n1 "$TAG")"
  [ "$tag_commit" == "$(git rev-parse HEAD)" ] \
    || die "tag $TAG already exists on $(git log -1 --format='%h %s' "$TAG"), not on HEAD. Pick the next version."
  TAG_EXISTS=true
else
  TAG_EXISTS=false
  latest="$(git describe --tags --abbrev=0 --match 'v*' 2>/dev/null || echo none)"
  echo "Latest tag: $latest; commits since: $(git rev-list --count "${latest}..HEAD" 2>/dev/null || echo '?')"
fi

echo "Releasing $TAG ($(git log -1 --format='%h %s')) to: ${ENVS[*]}"
confirm "Continue?"

# --- 2. Tests -----------------------------------------------------------------
if $SKIP_TESTS; then
  step "Skipping tests"
else
  step "Running Go tests"
  make test-go
fi

# --- 3. Version + tag ---------------------------------------------------------
if $TAG_EXISTS; then
  step "Tag $TAG already on HEAD, reusing it"
else
  step "Recording $VERSION and tagging $TAG"
  if [ "$(cat VERSION 2>/dev/null || true)" != "$VERSION" ]; then
    echo "$VERSION" > VERSION
    git add VERSION
    git commit --quiet -m "release $TAG"
  fi
  git tag -a "$TAG" -m "$TAG"
  git push --quiet origin main "$TAG"
  echo "Pushed main and $TAG"
fi

# --- 4. Images ----------------------------------------------------------------
image_exists() {
  local ns="${DOCKER_REPO%/*}" repo="${DOCKER_REPO#*/}"
  curl -fsS -o /dev/null "https://hub.docker.com/v2/namespaces/$ns/repositories/$repo/tags/$1-$TAG"
}
if image_exists api && image_exists ui && image_exists migrate; then
  step "Images for $TAG already on Docker Hub, skipping the build"
else
  step "Building and pushing images for $TAG"
  # Migrations run from the nodes during `ops deploy` (the DB only accepts them).
  ./.scripts/build-and-push.sh --skip-migrations unused "$TAG"
fi

# --- 5. Deploy ----------------------------------------------------------------
for env in "${ENVS[@]}"; do
  [ "$env" == prd ] && confirm "Deploy $TAG to PRODUCTION now?"
  step "Deploying $TAG to $env"
  (cd "$INFRA_DIR" && uv run ops deploy "$env" --tag "$TAG")
done

# --- 6. Record the release in the infra repo ----------------------------------
step "Recording the release in the infra repo"
if git -C "$INFRA_DIR" diff --quiet -- config/releases.yml; then
  echo "config/releases.yml already up to date"
else
  git -C "$INFRA_DIR" add config/releases.yml
  git -C "$INFRA_DIR" commit --quiet -m "chore: release $TAG to ${ENVS[*]}"
  git -C "$INFRA_DIR" push --quiet
  echo "Committed and pushed config/releases.yml"
fi

step "Done: $TAG is live on ${ENVS[*]}"
for env in "${ENVS[@]}"; do
  case "$env" in
    dev) url="https://api-dev.rottenbik.es" ;;
    prd) url="https://api.rottenbik.es" ;;
  esac
  printf '%s /readyz: ' "$env"
  curl -fsS -o /dev/null -w '%{http_code}\n' "$url/readyz" || echo "FAILED"
done
