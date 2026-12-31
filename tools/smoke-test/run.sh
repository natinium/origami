#!/usr/bin/env bash
# Clean-room registry smoke test (Spike 1 + Spike 3 parity).
# 1. serves the exported static registry (apps/web/out)
# 2. runs `shadcn add @origami/...` inside a disposable consumer
# 3. verifies installed files byte-exist and the gated pro namespace FAILS cleanly
set -uo pipefail
cd "$(dirname "$0")/../.."
command -v pnpm >/dev/null 2>&1 || export PATH="$HOME/.npm-global/bin:$PATH"

PORT="${ORIGAMI_SMOKE_PORT:-8791}"
SHADCN="${ORIGAMI_SHADCN_VERSION:-4.24.1}"
OUT_DIR="apps/web/out"

if [ ! -f "$OUT_DIR/r/free/ribbed-glass.json" ]; then
  echo "smoke: registry not built — run pnpm registry:build && pnpm --filter @origami/web build first"
  exit 1
fi

node apps/web/scripts/serve.mjs "$OUT_DIR" "$PORT" > /dev/null 2>&1 &
SERVER_PID=$!
trap 'kill $SERVER_PID 2>/dev/null' EXIT
sleep 1
curl -sf "http://127.0.0.1:$PORT/r/free/ribbed-glass.json" > /dev/null || { echo "smoke: server not serving registry"; exit 1; }

CONSUMER="$(mktemp -d)"
trap '[ "${ORIGAMI_SMOKE_KEEP:-0}" = "1" ] || rm -rf "$CONSUMER"' EXIT
mkdir -p "$CONSUMER/src"
cat > "$CONSUMER/src/app.css" <<'CSSEOF'
@import "tailwindcss";
@custom-variant dark (&:is(.dark *));
@theme inline {
	--color-background: var(--background);
	--color-foreground: var(--foreground);
}
:root {
	--background: #06070A;
	--foreground: #FAFAFA;
	--border: rgba(255, 255, 255, 0.08);
	--radius: 0.625rem;
}
CSSEOF

cat > "$CONSUMER/package.json" <<EOF
{ "name": "smoke-consumer", "private": true, "type": "module" }
EOF

cat > "$CONSUMER/tsconfig.json" <<'EOF'
{ "compilerOptions": { "target": "ES2022", "module": "ESNext", "moduleResolution": "bundler", "jsx": "react-jsx", "strict": true, "noEmit": true, "skipLibCheck": true } }
EOF

cat > "$CONSUMER/components.json" <<EOF
{
  "\$schema": "https://ui.shadcn.com/schema.json",
  "style": "base-nova",
  "rsc": true,
  "tsx": true,
  "tailwind": { "config": "", "css": "src/app.css", "baseColor": "neutral", "cssVariables": true, "prefix": "" },
  "iconLibrary": "lucide",
  "aliases": { "components": "components", "utils": "lib/utils", "ui": "components/ui", "lib": "lib", "hooks": "hooks" },
  "registries": {
    "@origami": { "url": "http://127.0.0.1:$PORT/r/free/{name}.json" },
    "@origami-pro": { "url": "http://127.0.0.1:$PORT/r/pro/{name}.json", "headers": { "Authorization": "Bearer ORIGAMI-SMOKE-INVALID" } }
  }
}
EOF

echo "== smoke: shadcn add @origami (free) =="
cd "$CONSUMER"
pnpm dlx shadcn@$SHADCN add @origami/ribbed-glass @origami/fold-dialog @origami/magnification-dock @origami/fold-tabs @origami/split-compare @origami/platinum-mesh @origami/counter-roll @origami/masked-reveal @origami/spotlight-card @origami/paper-grain --yes --overwrite > "$CONSUMER/add.log" 2>&1
ADD_EXIT=$?
tail -4 "$CONSUMER/add.log"
[ "${ORIGAMI_SMOKE_KEEP:-0}" = "1" ] && echo "consumer kept at: $CONSUMER"

pass=0; fail=0
check() { if eval "$2"; then echo "PASS $1"; pass=$((pass+1)); else echo "FAIL $1"; fail=$((fail+1)); fi; }

check "free add exit 0" "[ $ADD_EXIT -eq 0 ]"
check "ribbed-glass installed" "[ -f components/ribbed-glass.tsx ]"
check "fold-dialog installed" "[ -f components/fold-dialog.tsx ]"
check "magnification-dock installed" "[ -f components/magnification-dock.tsx ]"
check "fold-tabs installed" "[ -f components/fold-tabs.tsx ]"
check "split-compare installed" "[ -f components/split-compare.tsx ]"
check "platinum-mesh installed" "[ -f components/platinum-mesh.tsx ]"
check "counter-roll installed" "[ -f components/counter-roll.tsx ]"
check "masked-reveal installed" "[ -f components/masked-reveal.tsx ]"
check "spotlight-card installed" "[ -f components/spotlight-card.tsx ]"
check "paper-grain installed" "[ -f components/paper-grain.tsx ]"
check "installed component export present" "grep -q 'export function RibbedGlass' components/ribbed-glass.tsx"

echo "== smoke: gated pro namespace must fail cleanly =="
pnpm dlx shadcn@$SHADCN add @origami-pro/refraction-hero --yes --overwrite > "$CONSUMER/pro.log" 2>&1
PRO_EXIT=$?
check "pro add exit non-zero" "[ $PRO_EXIT -ne 0 ]"
check "no pro file written" "[ ! -f components/refraction-hero.tsx ]"

echo "clean-room smoke: $pass passed, $fail failed"
[ "$fail" -eq 0 ]
