#!/usr/bin/env node
/**
 * Seed the LOCAL REGISTRY_KV (wrangler dev mode) with all Pro registry items.
 *
 * Phase 3A gate: `wrangler dev` (worker/wrangler.dev.jsonc) runs in true KV
 * mode — pro items come from KV keys `{base|radix}/{name}.json`, exactly the
 * shape the production Worker reads once the founder provisions a KV-scoped
 * token (then kv-push-pro.sh --remote pushes the same keys remotely).
 *
 * Prereqs (all local, no network): `pnpm registry:build` (writes dist/r-pro),
 * then this script pushes every dist/r-pro/{base,radix}/*.json into the local
 * KV sim via `wrangler kv key put --local --config wrangler.dev.jsonc`.
 * Exits non-zero if dist/r-pro is empty (pro sources absent in checkout).
 */
import { execFileSync } from "node:child_process"
import { existsSync, readdirSync } from "node:fs"
import { join } from "node:path"

const ROOT = process.cwd()
if (!existsSync(join(ROOT, "pnpm-workspace.yaml"))) {
	console.error("seed-local-kv.mts must run from the monorepo root")
	process.exit(1)
}

const distBase = join(ROOT, "dist/r-pro/base")
const distRadix = join(ROOT, "dist/r-pro/radix")
if (!existsSync(distBase) || !existsSync(distRadix)) {
	console.error(
		"seed-local-kv: dist/r-pro/{base,radix} missing — run `pnpm registry:build` first (needs private pro sources)",
	)
	process.exit(1)
}

const files = (dir: string) => readdirSync(dir).filter((f) => f.endsWith(".json"))
const base = files(distBase)
const radix = files(distRadix)
if (base.length === 0) {
	console.error("seed-local-kv: dist/r-pro/base is empty (pro sources absent in this checkout)")
	process.exit(1)
}

const wrangler = ["--filter", "@orgami/worker", "exec", "wrangler", "kv", "key", "put"]
const config = ["--config", "wrangler.dev.jsonc", "--local", "--binding", "REGISTRY_KV"]

let count = 0
const put = (key: string, file: string) => {
	console.log(`kv put ${key}`)
	execFileSync("pnpm", [...wrangler, key, "--path", file, ...config], { cwd: ROOT, stdio: "pipe" })
	count++
}

for (const f of base) {
	put(`base/${f}`, join(distBase, f))
	put(f, join(distBase, f)) // flat alias = base (worker: /r/pro/<name>.json)
}
for (const f of radix) {
	put(`radix/${f}`, join(distRadix, f))
}

console.log(`seed-local-kv: seeded ${count} keys into local REGISTRY_KV (wrangler.dev.jsonc)`)
console.log('next: pnpm serve  →  http://localhost:8787  (KV mode: /api/health reports storage:"kv")')
