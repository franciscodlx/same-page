#!/usr/bin/env bash
# Tests the image the way it is deployed: refuses licensed data, runs hardened, survives a restart.
#   pnpm container:smoke
set -euo pipefail
cd "$(dirname "$0")/.."
NAME=same-page-smoke
PORT=${SMOKE_PORT:-7378}
URL="http://127.0.0.1:$PORT"
cleanup() {
  docker rm -f "$NAME" >/dev/null 2>&1 || true
  docker volume rm "$NAME" >/dev/null 2>&1 || true
}
trap cleanup EXIT
cleanup

echo "→ building"
docker build -q -t same-page:smoke . >/dev/null

if refusal=$(docker run --rm -e STL_DATA_DIR=/data same-page:smoke 2>&1) || ! grep -q 'must not have STL_DATA_DIR' <<<"$refusal"; then
  echo "✗ it did not refuse match data in production"
  exit 1
fi
echo "✓ refuses to start with match data"

docker run -d --name "$NAME" --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges:true \
  -v "$NAME:/data" -p "127.0.0.1:$PORT:7360" -e TRUST_PROXY=true -e KEEP_SESSIONS_DAYS=30 same-page:smoke >/dev/null
healthy() {
  for _ in $(seq 1 60); do
    curl -sf "$URL/healthz" >/dev/null && return
    sleep 0.5
  done
  docker logs --tail 40 "$NAME"
  exit 1
}
healthy
[ "$(docker exec "$NAME" id -un)" = node ] || { echo "✗ runs as root"; exit 1; }
echo "✓ runs read-only and without root"

node scripts/play.mjs "$URL"
node scripts/play.mjs "$URL" --rooms "${ROOMS:-50}"

room=$(curl -sf -X POST "$URL/api/rooms" -H 'content-type: application/json' -d '{"secondsPerScene":null}')
code=$(node -p 'JSON.parse(process.argv[1]).code' "$room")
docker restart "$NAME" >/dev/null
healthy
curl -sf "$URL/api/rooms/$code" >/dev/null
echo "✓ a room survives a restart"
if docker logs "$NAME" 2>&1 | grep -q '"level":50'; then
  docker logs --tail 40 "$NAME"
  exit 1
fi
echo "✓ no errors in the log"
