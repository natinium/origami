#!/usr/bin/env node
/**
 * Registry validation gates (run AFTER build-registry.mts).
 *
 *  1. `shadcn registry validate` on every emitted registry JSON (free static + pro dist)
 *  2. authoring rules re-checked against BUILT output (dashless cssVars keys, no nested
 *     @theme, explicit targets, namespaced registryDependencies)
 *  3. keyframe-reference check on built css (spike 1: unreferenced keyframes are dropped)
 */
import { execSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

const ROOT = process.cwd()
const SHADCN = process.env.ORIGAMI_SHADCN_VERSION ?? "4.24.1"
let failures = 0
const fail = (msg: string) => {
	console.error(`✗ ${msg}`)
	failures++
}

// 1. shadcn validate on the composed registry inputs (single-arg constraint:
//    `shadcn registry validate` accepts exactly one file per invocation)
const composed = [
	"build/registry.free-base.json",
	"build/registry.free-radix.json",
	"build/registry.pro-base.json",
	"build/registry.pro-radix.json",
].filter((p) => existsSync(join(ROOT, p)))
if (composed.length === 0) {
	fail("no composed registry inputs found — run `pnpm registry:build` first")
} else {
	// shadcn registry validate insists the root file be named `registry.json`;
	// stage each composed input under build/validate/<id>/registry.json first.
	const { mkdirSync, writeFileSync } = await import("node:fs")
	for (const c of composed) {
		const id = c.replace("build/registry.", "").replace(".json", "")
		const staged = join(ROOT, `build/validate/${id}`)
		mkdirSync(staged, { recursive: true })
		writeFileSync(join(staged, "registry.json"), readFileSync(join(ROOT, c), "utf8"))
		try {
			const out = execSync(`pnpm dlx shadcn@${SHADCN} registry validate build/validate/${id}/registry.json`, {
				cwd: ROOT,
				encoding: "utf8",
				stdio: ["ignore", "pipe", "pipe"],
			})
			console.log(out.trim())
		} catch (e: unknown) {
			const err = e as { stdout?: string; stderr?: string }
			fail(`shadcn registry validate failed for ${c}:\n${err.stdout ?? ""}${err.stderr ?? ""}`)
		}
	}
}

// 2/3. built-output authoring rules (scan every emitted item JSON)
const emitDirs = ["apps/web/public/r/free", "apps/web/public/r/free/radix", "dist/r-pro/base", "dist/r-pro/radix"]
const jsonFiles: string[] = []
for (const d of emitDirs) {
	const dp = join(ROOT, d)
	if (!existsSync(dp)) continue
	jsonFiles.push(
		...readdirSync(dp)
			.filter((f) => f.endsWith(".json") && f !== "registry.json")
			.map((f) => join(d, f)),
	)
}
for (const f of jsonFiles) {
	const item = JSON.parse(readFileSync(join(ROOT, f), "utf8")) as {
		name?: string
		files?: Array<{ target?: string | null; content?: string }>
		cssVars?: { theme?: Record<string, string> }
		css?: Record<string, unknown>
		registryDependencies?: string[]
	}
	const label = `${f} (${item.name ?? "?"})`
	for (const [k] of Object.entries(item.cssVars?.theme ?? {})) {
		if (k.startsWith("--")) fail(`${label}: cssVars.theme key "${k}" must be dashless`)
	}
	if (typeof item.css === "string") fail(`${label}: css must be a record`)
	if (item.css && "@theme" in item.css) fail(`${label}: css must not nest @theme (magicui#959)`)
	for (const file of item.files ?? []) {
		if (file.target === null || file.target === undefined) fail(`${label}: files entry missing explicit target`)
	}
	for (const dep of item.registryDependencies ?? []) {
		if (!dep.startsWith("@") && !dep.startsWith("http")) {
			fail(`${label}: registryDependency "${dep}" not namespaced (resolves to ui.shadcn.com)`)
		}
	}
	for (const key of Object.keys(item.css ?? {})) {
		const kf = key.match(/^@keyframes\s+([a-zA-Z0-9-]+)$/)
		if (!kf) continue
		const serialized = JSON.stringify(item)
		if (
			!serialized.includes(`animation:${kf[1]}`) &&
			!serialized.includes(`animation-name:${kf[1]}`) &&
			!serialized.includes(`${kf[1]} `) &&
			!serialized.includes(`animate-${kf[1]}`)
		) {
			fail(`${label}: keyframes "${kf[1]}" never referenced — Tailwind drops them`)
		}
	}
}

if (failures > 0) {
	console.error(`\nregistry:validate FAILED with ${failures} issue(s)`)
	process.exit(1)
}
console.log(`\nregistry:validate PASS (${jsonFiles.length} items, 0 issues)`)
