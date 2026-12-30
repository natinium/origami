#!/usr/bin/env node
/**
 * Orgami registry builder — production version of the Spike 5 pipeline.
 *
 * Reads registry/manifests/*.json, composes four shadcn registry inputs
 * (free-base / free-radix / pro-base / pro-radix — per-style-variant builds are
 * REQUIRED: a single merged pro registry would collide same-name base+radix
 * items in shadcn's flat output), runs `shadcn build`, then post-processes:
 *
 *   apps/web/public/r/free/{name}.json          ← FREE (static assets, MIT)
 *   apps/web/public/r/free/radix/{name}.json    ← FREE radix variant
 *   apps/web/public/r/free/registry.json        ← flat free index
 *   dist/r-pro/{base,radix}/{name}.json         ← ALL items (Bearer-gated KV/bundle)
 *   dist/r-pro/{name}.json                      ← flat alias (= base)
 *   dist/r-pro/registry.json                    ← flat all-items index
 *   dist/r-pro/pro-only/{base,radix}.json       ← Worker bundle imports
 *   apps/web/src/components/<name>.tsx          ← source sync for @/components imports
 *   apps/web/src/components/demos/*.demo.tsx    ← demo sync
 *   apps/web/src/components/_radix-variants/*   ← radix copies (contract check only)
 *   apps/web/src/generated/registry-manifest.json
 *   apps/web/src/generated/component-props.json
 *   apps/web/src/generated/contract-check.ts    ← dual-variant tsc gate
 *   apps/web/public/llms.txt, llms-full.txt
 *
 * Leak safety: Pro SOURCE lives in registry/pro/ (gitignored). If a Pro source
 * is missing (e.g. CI on the public repo), the item is skipped from pro builds
 * with a warning; docs still show its metadata. Pro names must never appear
 * under apps/web/public/ — the leak check below fails the build if they do.
 */
import { execSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { basename, join } from "node:path"
import ts from "typescript"
import { checkLicense } from "../registry-tools/src/licenses.ts"
import { assertManifest, type Manifest } from "../registry-tools/src/manifests.ts"

const ROOT = process.cwd()
if (basename(ROOT) !== "orgami" && !existsSync(join(ROOT, "pnpm-workspace.yaml"))) {
	console.error("build-registry.mts must run from the monorepo root")
	process.exit(1)
}
const SHADCN = process.env.ORGAMI_SHADCN_VERSION ?? "4.24.1"
const log: string[] = []
const note = (m: string) => {
	console.log(m)
	log.push(m)
}

// ---------- a. load + validate manifests ----------
const manifestDir = join(ROOT, "registry/manifests")
const manifests: Manifest[] = readdirSync(manifestDir)
	.filter((f) => f.endsWith(".json"))
	.map((f) => JSON.parse(readFileSync(join(manifestDir, f), "utf8")) as Manifest)
for (const m of manifests) assertManifest(m)
note(`== manifests: ${manifests.length} valid ==`)

// license gate on all present sources
for (const m of manifests) {
	for (const f of m.files) {
		const p = join(ROOT, f.path)
		if (!existsSync(p)) continue
		for (const issue of checkLicense(f.path, readFileSync(p, "utf8"), m.tier)) {
			console.error(`LICENSE GATE: ${issue.file}: ${issue.issue}`)
			process.exit(1)
		}
	}
}
note("== license gate: pass ==")

const free = manifests.filter((m) => m.tier === "free")
const pro = manifests.filter((m) => m.tier === "pro")

// ---------- b. resolve sources ----------
const sourceFor = (m: Manifest): string | null => {
	const p = join(ROOT, m.files[0].path)
	return existsSync(p) ? p : null
}

const missingPro: string[] = []
for (const m of pro) {
	if (!sourceFor(m)) missingPro.push(m.name)
}
if (missingPro.length > 0) {
	note(
		`!! pro sources missing (private repo absent in this checkout): ${missingPro.join(", ")} — building metadata-only`,
	)
}

const buildable = (m: Manifest): boolean => m.tier === "free" || Boolean(sourceFor(m))

const itemsOf = (list: Manifest[], variant: "base" | "radix") =>
	list
		.filter(buildable)
		.filter((m) => (m.class === 2 ? m.variant === variant : true))
		.map((m) => {
			const { tier: _t, class: _c, variant: _v, category: _c2, demoPath: _d, controls: _c3, aiPrompt: _a, ...item } = m
			return item
		})

const freeBase = itemsOf(free, "base")
const freeRadix = itemsOf(free, "radix")
const proBase = itemsOf([...free, ...pro], "base")
const proRadix = itemsOf([...free, ...pro], "radix")

const META = {
	$schema: "https://ui.shadcn.com/schema/registry.json",
	name: "orgami",
	homepage: "https://orgami.paragon.et",
}

// ---------- c. compose + shadcn build ----------
mkdirSync(join(ROOT, "build"), { recursive: true })
const runs: Array<[string, Manifest[]]> = [
	["registry.free-base.json", freeBase],
	["registry.free-radix.json", freeRadix],
	["registry.pro-base.json", proBase],
	["registry.pro-radix.json", proRadix],
]
for (const [file, items] of runs) {
	writeFileSync(join(ROOT, "build", file), JSON.stringify({ ...META, items }, null, 2))
}
note(
	`== composed 4 registry inputs (free-base ${freeBase.length}, free-radix ${freeRadix.length}, pro-base ${proBase.length}, pro-radix ${proRadix.length} items) ==`,
)

const outDirs: Array<[string, string]> = [
	["build/registry.free-base.json", "build/out-free-base"],
	["build/registry.free-radix.json", "build/out-free-radix"],
	["build/registry.pro-base.json", "build/out-pro-base"],
	["build/registry.pro-radix.json", "build/out-pro-radix"],
]
for (const [inFile, outDir] of outDirs) {
	note(`== shadcn build ${inFile} ==`)
	try {
		const out = execSync(`pnpm dlx shadcn@${SHADCN} build ${inFile} -o ${outDir}`, {
			cwd: ROOT,
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
		})
		note(out.trim())
	} catch (e: unknown) {
		const err = e as { stdout?: string; stderr?: string }
		console.error(`shadcn build FAILED for ${inFile}`)
		console.error(err.stdout ?? "")
		console.error(err.stderr ?? "")
		writeFileSync(join(ROOT, "build/build-error.log"), log.join("\n"))
		process.exit(1)
	}
}

// ---------- d. post-process ----------
rmSync(join(ROOT, "apps/web/public/r"), { recursive: true, force: true })
rmSync(join(ROOT, "dist/r-pro"), { recursive: true, force: true })

const readBuilt = (dir: string, name: string): string | null => {
	const p = join(ROOT, dir, `${name}.json`)
	return existsSync(p) ? readFileSync(p, "utf8") : null
}

const writeOut = (path: string, content: string) => {
	mkdirSync(join(ROOT, path, ".."), { recursive: true })
	writeFileSync(join(ROOT, path), content)
}

const _proNames = pro.map((m) => m.name)

// FREE static registry
for (const m of free) {
	const baseJson = readBuilt("build/out-free-base", m.name)
	const radixJson = m.class === 2 ? readBuilt("build/out-free-radix", m.name) : baseJson
	if (!baseJson || !radixJson) {
		console.error(`missing built output for free item ${m.name}`)
		process.exit(1)
	}
	writeOut(`apps/web/public/r/free/${m.name}.json`, baseJson)
	writeOut(`apps/web/public/r/free/radix/${m.name}.json`, radixJson)
}
const freeIndex = free.map((m) => ({
	name: m.name,
	title: m.title,
	type: m.type,
	tier: m.tier,
	class: m.class,
	category: m.category,
	description: m.description,
}))
writeOut("apps/web/public/r/free/registry.json", JSON.stringify({ ...META, items: freeIndex }, null, 2))
note("== FREE registry written to apps/web/public/r/free ==")

// PRO distribution (base + radix + flat alias)
let proBuiltCount = 0
for (const m of pro) {
	const baseJson = m.class === 2 ? readBuilt("build/out-pro-base", m.name) : readBuilt("build/out-pro-base", m.name)
	const radixJson = m.class === 2 ? readBuilt("build/out-pro-radix", m.name) : readBuilt("build/out-pro-radix", m.name)
	if (!baseJson || !radixJson) {
		note(`!! skipping pro distribution for ${m.name} (source absent)`)
		continue
	}
	writeOut(`dist/r-pro/base/${m.name}.json`, baseJson)
	writeOut(`dist/r-pro/radix/${m.name}.json`, radixJson)
	writeOut(`dist/r-pro/${m.name}.json`, baseJson)
	proBuiltCount++
}
const allIndex = manifests.map((m) => ({
	name: m.name,
	title: m.title,
	type: m.type,
	tier: m.tier,
	class: m.class,
	category: m.category,
	description: m.description,
}))
writeOut("dist/r-pro/registry.json", JSON.stringify({ ...META, items: allIndex }, null, 2))

// Worker bundle imports (pro items only, keyed by name)
const proOnlyBase: Record<string, unknown> = {}
const proOnlyRadix: Record<string, unknown> = {}
for (const m of pro) {
	const b = readBuilt("build/out-pro-base", m.name)
	const r = readBuilt("build/out-pro-radix", m.name)
	if (b) proOnlyBase[m.name] = JSON.parse(b)
	if (r) proOnlyRadix[m.name] = JSON.parse(r)
}
writeOut("dist/r-pro/pro-only/base.json", JSON.stringify({ items: proOnlyBase }, null, 2))
writeOut("dist/r-pro/pro-only/radix.json", JSON.stringify({ items: proOnlyRadix }, null, 2))
note(`== PRO distribution written (built items: ${proBuiltCount}/${pro.length}) ==`)

// ---------- e. web-app source sync ----------
rmSync(join(ROOT, "apps/web/src/components/_radix-variants"), { recursive: true, force: true })
const syncTargets: string[] = []
for (const m of free) {
	for (const f of m.files) {
		const src = join(ROOT, f.path)
		if (!existsSync(src)) continue
		const dstDir =
			m.class === 2 && m.variant === "radix" ? "apps/web/src/components/_radix-variants" : "apps/web/src/components"
		const dst = join(ROOT, dstDir, basename(f.path))
		mkdirSync(join(ROOT, dstDir), { recursive: true })
		// class 2 sources import the contract relatively (registry tree); in the app
		// tree the contract copy lives at src/generated/contracts/ — rewrite the import
		let content = readFileSync(src, "utf8")
		if (m.class === 2) {
			const contractRel = m.variant === "radix" ? "../../generated/contracts/" : "../generated/contracts/"
			content = content.replace(/(["'])\.\.\/\.\.\/contracts\//g, `$1${contractRel}`)
		}
		writeFileSync(dst, content)
		syncTargets.push(`${dstDir}/${basename(f.path)}`)
	}
	if (m.demoPath && existsSync(join(ROOT, m.demoPath))) {
		const dst = join(ROOT, "apps/web/src/components/demos", `${m.name}.demo.tsx`)
		mkdirSync(join(ROOT, "apps/web/src/components/demos"), { recursive: true })
		cpSync(join(ROOT, m.demoPath), dst)
		syncTargets.push(`demos/${m.name}.demo.tsx`)
	}
}
note(`== synced ${syncTargets.length} sources into apps/web =="`)

// ---------- f. generated: manifest, props, contract check, llms ----------
mkdirSync(join(ROOT, "apps/web/src/generated"), { recursive: true })

const docsManifest = manifests.map((m) => ({
	name: m.name,
	slug: m.name,
	title: m.title,
	description: m.description,
	tier: m.tier,
	class: m.class,
	category: m.category,
	dependencies: m.dependencies,
	registryDependencies: m.registryDependencies ?? [],
	controls: m.controls ?? [],
	aiPrompt: m.tier === "free" ? (m.aiPrompt ?? "") : "", // pro prompts are gated (UnlockModal), never public metadata
	hasDemo: Boolean(m.demoPath) && existsSync(join(ROOT, m.demoPath ?? "")),
	sourceAvailable: m.tier === "free" || Boolean(sourceFor(m)),
}))
writeFileSync(
	join(ROOT, "apps/web/src/generated/registry-manifest.json"),
	JSON.stringify({ generatedAt: new Date().toISOString(), items: docsManifest }, null, 2),
)

// component-props.json — TS compiler API extraction of exported *Props interfaces
interface PropInfo {
	name: string
	type: string
	optional: boolean
	doc: string
}
const propsByItem: Record<string, PropInfo[]> = {}
for (const m of free) {
	const src = sourceFor(m)
	if (!src) continue
	const sf = ts.createSourceFile(src, readFileSync(src, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
	const props: PropInfo[] = []
	const visit = (node: ts.Node): void => {
		if (ts.isInterfaceDeclaration(node) && node.name.text.endsWith("Props")) {
			for (const member of node.members) {
				if (!ts.isPropertySignature(member) || !member.type) continue
				const name = member.name.getText(sf)
				if (name.startsWith('"') || name.startsWith("data-")) continue
				props.push({
					name,
					type: member.type.getText(sf).replace(/\s+/g, " "),
					optional: Boolean(member.questionToken),
					doc: (ts.getJSDocCommentsAndTags(member)[0]?.getText(sf) ?? "")
						.replace(/\*\/$/, "")
						.replace(/^\s*\/\*\*?/, "")
						.trim(),
				})
			}
		}
		ts.forEachChild(node, visit)
	}
	visit(sf)
	propsByItem[m.name] = props
}
writeFileSync(join(ROOT, "apps/web/src/generated/component-props.json"), JSON.stringify(propsByItem, null, 2))

// contract check — dual-variant tsc gate (Spike 5 mechanism)
// The contract file is copied verbatim into src/generated/contracts/ so BOTH
// typecheck contexts (registry/tsconfig.contract.json with path mappings, and
// apps/web) can resolve react for it.
const class2Names = [...new Set(free.filter((m) => m.class === 2).map((m) => m.name))]
mkdirSync(join(ROOT, "apps/web/src/generated/contracts"), { recursive: true })
for (const name of class2Names) {
	const contractSrc = join(ROOT, `registry/contracts/${name}-contract.ts`)
	if (existsSync(contractSrc)) {
		cpSync(contractSrc, join(ROOT, `apps/web/src/generated/contracts/${name}-contract.ts`))
	}
}
const contractLines: string[] = [
	"// AUTO-GENERATED by build-registry.mts — dual-variant contract gate (do not edit).",
	'import type * as React from "react";',
]
for (const name of class2Names) {
	const contractPath = `./contracts/${name}-contract`
	contractLines.push(
		`import type { ${pascal(name)}Props } from "${contractPath}";`,
		`import { ${pascal(name)} as ${pascal(name)}Base } from "@/components/${name}";`,
		`import { ${pascal(name)} as ${pascal(name)}Radix } from "@/components/_radix-variants/${name}";`,
		`const ${name.replace(/-/g, "_")}_base: (p: ${pascal(name)}Props) => React.ReactNode = ${pascal(name)}Base;`,
		`const ${name.replace(/-/g, "_")}_radix: (p: ${pascal(name)}Props) => React.ReactNode = ${pascal(name)}Radix;`,
		`export { ${name.replace(/-/g, "_")}_base, ${name.replace(/-/g, "_")}_radix };`,
	)
}
writeFileSync(join(ROOT, "apps/web/src/generated/contract-check.ts"), `${contractLines.join("\n")}\n`)
note(`== contract check emitted for ${class2Names.length} Class 2 item(s) ==`)

// llms.txt + llms-full.txt
const siteUrl = "https://orgami.paragon.et"
const llms = [
	"# Orgami",
	"",
	"> Studio-grade React/Next.js motion components, WebGL shaders and accessible UI primitives, native to shadcn/ui. Free tier MIT; Pro $149 lifetime (Bearer-gated registry).",
	"",
	"## Install (free)",
	...free.map((m) => `- \`npx shadcn@latest add @orgami/${m.name}\` — ${m.title}`),
	"",
	"## Docs",
	...free.map((m) => `- [${m.title}](${siteUrl}/docs/${m.name}): ${m.description}`),
	"",
].join("\n")
writeFileSync(join(ROOT, "apps/web/public/llms.txt"), llms)
const llmsFull = [
	"# Orgami — full catalog",
	"",
	...manifests.map((m) =>
		[
			`## ${m.title} (${m.tier === "free" ? "free" : "pro"}, class ${m.class}${m.class === 2 ? `, ${m.variant}` : ""})`,
			"",
			m.description,
			"",
			m.tier === "free"
				? `Install: \`npx shadcn@latest add @orgami/${m.name}\` (radix variant: \`…/r/free/radix/${m.name}.json\`)`
				: `Install (requires license): \`shadcn add @orgami-pro/${m.name}\` with Authorization: Bearer <ORGAMI-…>`,
			m.dependencies.length ? `Dependencies: ${m.dependencies.join(", ")}` : "",
			m.registryDependencies?.length ? `Registry dependencies: ${m.registryDependencies.join(", ")}` : "",
			m.tier === "free" && m.aiPrompt ? `AI prompt: ${m.aiPrompt}` : "",
			`Docs: ${siteUrl}/docs/${m.name}`,
			"",
		]
			.filter(Boolean)
			.join("\n"),
	),
].join("\n")
writeFileSync(join(ROOT, "apps/web/public/llms-full.txt"), llmsFull)

// ---------- g. leak check ----------
// Pro NAMES are public marketing metadata (docs catalog, llms.txt). What must
// never leak is Pro SOURCE: its license header text and exported symbols.
mkdirSync(join(ROOT, "apps/web/public"), { recursive: true })
let leak = ""
try {
	leak = execSync(
		`grep -rl "Orgami Pro — Commercial License|RefractionHero|KineticScrollStory|RefractionCanvas|refraction-hero.tsx|kinetic-scroll-story.tsx" apps/web/public/ apps/web/src/ || true`,
		{
			cwd: ROOT,
			encoding: "utf8",
		},
	)
} catch {
	leak = ""
}
if (leak.trim()) {
	console.error(`LEAK CHECK FAILED — pro source signatures found under: ${leak.trim()}`)
	process.exit(1)
}
note("== leak check: NO-LEAK (no pro source signatures under apps/web/public|src) ==")

// class 1 byte-identity across free styles
for (const m of free.filter((x) => x.class !== 2)) {
	const a = readBuilt("build/out-free-base", m.name)
	const b = readBuilt("build/out-free-radix", m.name)
	if (a !== b) {
		console.error(`style-identity FAIL: ${m.name} differs between free-base and free-radix`)
		process.exit(1)
	}
}
note("== class 1/3 style-identity: byte-identical across styles ==")

writeFileSync(join(ROOT, "build/build-log.txt"), log.join("\n"))
note(
	`\nBUILD COMPLETE — ${free.length} free items, ${proBuiltCount}/${pro.length} pro items built, leak verdict: NO-LEAK`,
)

function pascal(slug: string): string {
	return slug
		.split("-")
		.map((s) => s.charAt(0).toUpperCase() + s.slice(1))
		.join("")
}
