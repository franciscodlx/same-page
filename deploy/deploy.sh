#!/usr/bin/env bash
# Puts the public demo on the homelab: copies the sources, builds the image there and restarts it.
#   pnpm deploy:homelab [ssh-target]     default franciscodlx@nitro-lab (Tailscale on)
set -euo pipefail
TARGET="${1:-franciscodlx@nitro-lab}"
URL=https://samepage.franciscodlx.dev
cd "$(dirname "$0")/.."

echo "→ copying sources to $TARGET:~/same-page/src"
COPYFILE_DISABLE=1 tar --no-xattrs -czf - --exclude=node_modules --exclude=dist --exclude=coverage \
  package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json Dockerfile .dockerignore \
  packages/core/package.json packages/core/tsconfig.json packages/core/src \
  apps/api/package.json apps/api/src \
  apps/web/package.json apps/web/tsconfig.json apps/web/vite.config.ts apps/web/index.html \
  apps/web/public apps/web/src deploy/compose.yaml |
  ssh "$TARGET" 'rm -rf ~/same-page/src && mkdir -p ~/same-page/src && tar xzf - -C ~/same-page/src'

echo "→ building and starting"
ssh "$TARGET" bash -s <<'REMOTE'
set -euo pipefail
cd ~/same-page/src
docker compose -f deploy/compose.yaml up -d --build --quiet-pull
for _ in $(seq 1 40); do
  if curl -sf http://127.0.0.1:7360/healthz; then echo; exit 0; fi
  sleep 1
done
echo "It did not answer. Last logs:"
docker compose -f deploy/compose.yaml logs --tail 50 app
exit 1
REMOTE

if [ "$(curl -s -m 10 "$URL/healthz")" = '{"ok":true,"scenes":"practice"}' ]; then
  node scripts/play.mjs "$URL"
else
  echo "Running on the server, but $URL does not reach it yet. See docs/DEPLOY.md, step 2."
fi
