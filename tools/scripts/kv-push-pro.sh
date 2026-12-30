#!/usr/bin/env bash
# Upload Pro registry items to Cloudflare KV (base + radix + flat aliases).
# Usage: kv-push-pro.sh [--remote]   (default: --local for wrangler dev)
# Requires dist/r-pro/{base,radix}/*.json (built by build-registry.mts when the
# private pro sources are present) and CLOUDFLARE_API_TOKEN/CLOUDFLARE_ACCOUNT_ID
# for --remote. Namespace: CF_KV_NAMESPACE_ID env or REGISTRY_KV binding in
# worker/wrangler.jsonc.
set -euo pipefail
cd "$(dirname "$0")/../.."

MODE="local"
[ "${1:-}" = "--remote" ] && MODE="remote"

if [ -n "${CF_KV_NAMESPACE_ID:-}" ]; then
  NS_ARGS=(--namespace-id "$CF_KV_NAMESPACE_ID")
else
  NS_ARGS=(--binding REGISTRY_KV)
fi

FLAG=""
[ "$MODE" = "local" ] && FLAG="--local"

if ! ls dist/r-pro/base/*.json >/dev/null 2>&1; then
  echo "kv-push-pro: no dist/r-pro/base/*.json (pro sources absent in this checkout) — nothing to upload"
  exit 0
fi

push_dir() {
  local dir="$1" prefix="$2"
  for f in "$dir"/*.json; do
    local name
    name="$(basename "$f")"
    echo "kv put ${prefix}/${name}"
    pnpm --filter @orgami/worker exec wrangler kv key put "${prefix}/${name}" --path "$f" ${FLAG} "${NS_ARGS[@]}"
    # flat alias only for base (default style served at /r/pro/{name}.json)
    if [ "$prefix" = "base" ]; then
      pnpm --filter @orgami/worker exec wrangler kv key put "${name}" --path "$f" ${FLAG} "${NS_ARGS[@]}"
    fi
  done
}

push_dir dist/r-pro/base base
push_dir dist/r-pro/radix radix
echo "kv-push-pro: done (${MODE})"
