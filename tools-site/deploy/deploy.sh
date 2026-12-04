#!/usr/bin/env bash
# Build Halo Tools and upload dist/ to your server with rsync over SSH.
# Usage:
#   DEPLOY_HOST=user@your-vps DEPLOY_PATH=/var/www/tools.halosyahrul.com ./deploy/deploy.sh
# Optional: DEPLOY_SSH_PORT=22, SKIP_BUILD=1 (upload the existing dist/ as-is).
set -euo pipefail

: "${DEPLOY_HOST:?set DEPLOY_HOST, e.g. user@203.0.113.10}"
: "${DEPLOY_PATH:?set DEPLOY_PATH, e.g. /var/www/tools.halosyahrul.com}"
PORT="${DEPLOY_SSH_PORT:-22}"

cd "$(dirname "$0")/.."
export ASTRO_TELEMETRY_DISABLED=1

if [[ "${SKIP_BUILD:-}" != "1" ]]; then
  pnpm install --frozen-lockfile
  pnpm build
fi

test -f dist/index.html || { echo "dist/ is missing; build first" >&2; exit 1; }

# Upload hashed assets first, then pages, so no page ever points at an asset that isn't there yet.
rsync -az -e "ssh -p $PORT" dist/_astro/ "$DEPLOY_HOST:$DEPLOY_PATH/dist/_astro/"
rsync -az --delete -e "ssh -p $PORT" dist/ "$DEPLOY_HOST:$DEPLOY_PATH/dist/"

echo "Deployed to $DEPLOY_HOST:$DEPLOY_PATH/dist. Check: curl -sI https://tools.halosyahrul.com/"
