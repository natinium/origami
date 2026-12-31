#!/usr/bin/env bash
# Upload Pro registry items to Cloudflare KV (base + radix + flat aliases).
# Usage: kv-push-pro.sh [--cf | --remote | --local]
#   --cf      official cf CLI remote write (primary ops path; agent-first)
#   --remote  wrangler remote write (CI fallback; used by deploy.yml)
#   --local   wrangler local simulator (default; pairs with wrangler dev)
# Requires dist/r-pro/{base,radix}/*.json (built by build-registry.mts when the
# private pro sources are present) and CLOUDFLARE_API_TOKEN/CLOUDFLARE_ACCOUNT_ID
# for --cf/--remote. Namespace: CF_KV_NAMESPACE_ID env or the REGISTRY_KV
# binding id in worker/wrangler.jsonc.
set -euo pipefail
cd "$(dirname "$0")/../.."

MODE="local"
case "${1:-}" in
	--cf) MODE="cf" ;;
	--remote) MODE="remote" ;;
	--local | "") MODE="local" ;;
	*)
		echo "kv-push-pro: unknown flag '${1}' (use --cf, --remote or --local)" >&2
		exit 2
		;;
esac

# Resolve the REGISTRY_KV namespace id: CF_KV_NAMESPACE_ID env wins, else a
# JSONC-aware read of the REGISTRY_KV binding in worker/wrangler.jsonc.
resolve_ns_id() {
	if [ -n "${CF_KV_NAMESPACE_ID:-}" ]; then
		printf '%s\n' "$CF_KV_NAMESPACE_ID"
		return
	fi
	node -e '
		const fs = require("fs");
		const raw = fs.readFileSync("worker/wrangler.jsonc", "utf8");
		const json = JSON.parse(raw.replace(/(^|\s)\/\/[^\n]*/g, "$1"));
		const kv = (json.kv_namespaces || []).find((n) => n.binding === "REGISTRY_KV");
		if (!kv || !kv.id) {
			console.error("kv-push-pro: no REGISTRY_KV binding id in worker/wrangler.jsonc and CF_KV_NAMESPACE_ID is unset");
			process.exit(1);
		}
		console.log(kv.id);
	'
}

if ! ls dist/r-pro/base/*.json >/dev/null 2>&1; then
	echo "kv-push-pro: no dist/r-pro/base/*.json (pro sources absent in this checkout) — nothing to upload"
	exit 0
fi

NS_ID="$(resolve_ns_id)"

push_cf() {
	local dir="$1" prefix="$2"
	local f name
	for f in "$dir"/*.json; do
		name="$(basename "$f")"
		echo "cf kv put ${prefix}/${name}"
		cf kv keys put "${prefix}/${name}" --namespace-id "$NS_ID" --file "$f" --quiet
		# flat alias only for base (default style served at /r/pro/{name}.json)
		if [ "$prefix" = "base" ]; then
			cf kv keys put "${name}" --namespace-id "$NS_ID" --file "$f" --quiet
		fi
	done
}

push_wrangler() {
	local dir="$1" prefix="$2" flag="$3"
	local f name
	for f in "$dir"/*.json; do
		name="$(basename "$f")"
		echo "kv put ${prefix}/${name}"
		pnpm --filter @origami/worker exec wrangler kv key put "${prefix}/${name}" --path "$f" $flag --namespace-id "$NS_ID"
		# flat alias only for base (default style served at /r/pro/{name}.json)
		if [ "$prefix" = "base" ]; then
			pnpm --filter @origami/worker exec wrangler kv key put "${name}" --path "$f" $flag --namespace-id "$NS_ID"
		fi
	done
}

case "$MODE" in
	cf)
		push_cf dist/r-pro/base base
		push_cf dist/r-pro/radix radix
		;;
	remote)
		push_wrangler dist/r-pro/base base ""
		push_wrangler dist/r-pro/radix radix ""
		;;
	local)
		push_wrangler dist/r-pro/base base "--local"
		push_wrangler dist/r-pro/radix radix "--local"
		;;
esac
echo "kv-push-pro: done (mode=${MODE}, namespace=${NS_ID})"
