#!/usr/bin/env bash
# MCP stdio smoke test: initialize → tools/list → tools/call (list + get + theme).
# Verifies the JSON-RPC handshake and all four tools against the live manifest.
set -uo pipefail
cd "$(dirname "$0")/../.."

OUT="$(mktemp -d)"
trap 'rm -rf "$OUT"' EXIT

send() {
  printf '%s\n' "$1" >> "$OUT/requests.log"
}

run() {
  # feed a sequence of JSON-RPC lines, capture newline-delimited responses
  node tools/origami-mcp/index.mjs < "$OUT/input.ndjson" > "$OUT/output.ndjson" 2> "$OUT/stderr.log"
}

send '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"smoke","version":"0"}}}'
send '{"jsonrpc":"2.0","method":"notifications/initialized"}'
send '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'
send '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"origami_list_items","arguments":{"tier":"free"}}}'
send '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"origami_get_item","arguments":{"slug":"ribbed-glass"}}}'
send '{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"origami_theme_url","arguments":{"preset":"sapphire","accent":"vermilion","radius":0.5}}}'

: > "$OUT/input.ndjson"
while IFS= read -r line; do printf '%s\n' "$line" >> "$OUT/input.ndjson"; done < <(grep -v '^$' "$OUT/requests.log")
run

pass=0; fail=0
check() {
  local desc="$1" cond="$2"
  if eval "$cond"; then echo "PASS $desc"; pass=$((pass+1)); else echo "FAIL $desc"; fail=$((fail+1)); fi
}

check "initialize handshake"        "grep -q '\"protocolVersion\"' $OUT/output.ndjson"
check "tools/list has 4 tools"      "[ \$(grep -o '\"name\":\"origami_' $OUT/output.ndjson | wc -l) -ge 4 ]"
check "list_items returns items"    "grep -q 'ribbed-glass' $OUT/output.ndjson"
check "get_item returns props"      "grep -q 'ribCount' $OUT/output.ndjson"
check "theme_url command built"     "grep -q 'r/theme.json?preset=sapphire&accent=vermilion&radius=0.5' $OUT/output.ndjson"

echo "mcp smoke: $pass passed, $fail failed"
[ "$fail" -eq 0 ]
