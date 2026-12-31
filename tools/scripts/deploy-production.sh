#!/usr/bin/env bash
# One-command production deploy (run from the founder's machine with a token
# that has Workers Scripts:Edit + Workers Assets:Edit [+ Workers KV Storage:Edit]).
#
#   export CLOUDFLARE_API_TOKEN=cfat_...
#   export CLOUDFLARE_ACCOUNT_ID=77f53c347cf00ced45697bcaf310633c
#   bash tools/scripts/deploy-production.sh
#
# Steps: registry build → static export → verify artifacts → deploy Worker
# (assets + bundle mode) → smoke the live URL. Pro items ship from the private
# sources in this checkout; public CI ships an empty pro bundle by design.
set -euo pipefail
cd "$(dirname "$0")/../.."
command -v pnpm >/dev/null 2>&1 || export PATH="$HOME/.npm-global/bin:$PATH"

: "${CLOUDFLARE_API_TOKEN:?export CLOUDFLARE_API_TOKEN first}"
: "${CLOUDFLARE_ACCOUNT_ID:?export CLOUDFLARE_ACCOUNT_ID first}"

echo "== 1/4 registry build =="
pnpm registry:build
pnpm registry:validate
pnpm license:check
pnpm leak:check

echo "== 2/4 static export =="
pnpm --filter @origami/web build
test -f apps/web/out/404.html
test -f apps/web/out/r/free/ribbed-glass.json

echo "== 3/4 deploy =="
if [ -n "${CF_KV_NAMESPACE_ID:-}" ]; then
  echo "KV mode: uploading pro items to REGISTRY_KV ($CF_KV_NAMESPACE_ID)"
  bash tools/scripts/kv-push-pro.sh --remote
fi
pnpm --filter @origami/worker exec wrangler deploy

echo "== 4/4 live smoke =="
URL="${ORIGAMI_LIVE_URL:-}"
if [ -z "$URL" ]; then
  SUB="$(pnpm --filter @origami/worker exec wrangler whoami 2>/dev/null | grep -oE '[a-z0-9-]+\.workers\.dev' | head -1 || true)"
  URL="https://origami.${SUB:-<workers-dev-subdomain>}"
fi
echo "target: $URL"
for path in / /docs/ribbed-glass /r/free/ribbed-glass.json "/r/theme.json?preset=obsidian" /api/health /nonexistent-404 /r/pro/base/refraction-hero.json; do
  printf "%-42s %s\n" "$path" "$(curl -s -o /dev/null -w '%{http_code}' "$URL$path")"
done
echo "expected: 200 200 200 200 200 404 401"
echo "deploy-production: done"
