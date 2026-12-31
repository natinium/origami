#!/usr/bin/env node
/**
 * Origami OSS mirror exporter (Phase 3B).
 *
 * Builds `dist/oss-mirror/` — the exact tree that will become the future
 * public `paragon/origami-ui` repository. ONLY free-tier content is copied:
 *
 *   dist/oss-mirror/registry/shared/*.tsx        MIT component sources
 *   dist/oss-mirror/registry/pages/*.tsx         fold-starter (free class 3)
 *   dist/oss-mirror/registry/primitives/**       base + radix dual variants
 *   dist/oss-mirror/registry/demos/*.tsx         demo wrappers
 *   dist/oss-mirror/registry/contracts/*.ts      class 2 contracts
 *   dist/oss-mirror/registry/manifests/*.json    FREE manifests only
 *   dist/oss-mirror/public/r/free/**             built registry JSON (public)
 *   dist/oss-mirror/skills/origami/SKILL.md       agent skill file
 *   dist/oss-mirror/LICENSE                      MIT
 *
 * Then the mirror is scanned with the SAME gates used on the private repo:
 *   leak:check    — zero Pro signatures anywhere in the mirror
 *   license:check — every copied source carries the MIT header, zero GSAP
 * Exit non-zero if either gate trips. Run: node tools/scripts/export-oss-mirror.mts
 */
import { execSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const ROOT = process.cwd()
if (!existsSync(join(ROOT, "pnpm-workspace.yaml"))) {
	console.error("export-oss-mirror.mts must run from the monorepo root")
	process.exit(1)
}

const OUT = join(ROOT, "dist/oss-mirror")
rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

const copyTree = (src: string, dst: string) => {
	if (!existsSync(src)) return
	mkdirSync(join(OUT, dst), { recursive: true })
	cpSync(src, join(OUT, dst), { recursive: true })
}

// ---- free-tier registry sources ----
copyTree("registry/shared", "registry/shared")
copyTree("registry/pages", "registry/pages")
copyTree("registry/primitives", "registry/primitives")
copyTree("registry/demos", "registry/demos")
copyTree("registry/contracts", "registry/contracts")

// manifests: FREE tier only (pro manifests stay private marketing metadata)
mkdirSync(join(OUT, "registry/manifests"), { recursive: true })
const manifestDir = join(ROOT, "registry/manifests")
let freeManifests = 0
for (const f of readdirSync(manifestDir).filter((x) => x.endsWith(".json"))) {
	const m = JSON.parse(readFileSync(join(manifestDir, f), "utf8")) as { tier?: string }
	if (m.tier !== "free") continue
	cpSync(join(manifestDir, f), join(OUT, "registry/manifests", f))
	freeManifests++
}

// ---- public registry artifacts (free only) ----
copyTree("apps/web/public/r/free", "public/r/free")
copyTree("skills/origami", "skills/origami")

// ---- license ----
const licenseSrc = join(ROOT, "LICENSE")
if (existsSync(licenseSrc)) cpSync(licenseSrc, join(OUT, "LICENSE"))
else writeFileSync(join(OUT, "LICENSE"), "MIT License — see origami.paragon.et\n")

// README pointing at the real registry
writeFileSync(
	join(OUT, "README.md"),
	`# origami-ui (OSS mirror)\n\nFree tier of Origami — ${freeManifests} MIT registry items: motion components, WebGL shader wrappers and Base UI/Radix dual-variant primitives, native to shadcn/ui.\n\n\`\`\`bash\nnpx shadcn@latest add @origami/ribbed-glass\n\`\`\`\n\nPro tier ($149 lifetime) lives in the gated registry — not part of this mirror.\n`,
)

// ---- gate 1: zero Pro signatures inside the mirror ----
const PRO_SIGNATURES = [
	"Origami Pro — Commercial License",
	"RefractionHero",
	"KineticScrollStory",
	"KansoDevPage",
	"LuminaAiPage",
	"AtelierStudioPage",
	"MeridianFintechPage",
	"PulseLaunchPage",
	"SableCommercePage",
	"OrbitChangelogPage",
	"VeritasTrustPage",
	"TerraTopographyPage",
	"FoundryCliPage",
	"kanso-dev.tsx",
	"lumina-ai.tsx",
	"atelier-studio.tsx",
	"meridian-fintech.tsx",
	"pulse-launch.tsx",
	"sable-commerce.tsx",
	"orbit-changelog.tsx",
	"veritas-trust.tsx",
	"terra-topography.tsx",
	"foundry-cli.tsx",
]
let leakHits = ""
try {
	leakHits = execSync(`grep -rlF ${PRO_SIGNATURES.map((s) => `-e "${s}"`).join(" ")} ${OUT} || true`, {
		cwd: ROOT,
		encoding: "utf8",
	})
} catch {
	leakHits = ""
}
if (leakHits.trim()) {
	console.error(`OSS MIRROR LEAK — pro signatures found in:\n${leakHits}`)
	process.exit(1)
}

// ---- gate 2: license hygiene on every copied source ----
const sources: string[] = []
const walk = (dir: string): void => {
	if (!existsSync(dir)) return
	for (const e of readdirSync(dir, { withFileTypes: true })) {
		const p = join(dir, e.name)
		if (e.isDirectory()) walk(p)
		else if (/\.(tsx?|mts?)$/.test(e.name)) sources.push(p)
	}
}
walk(join(OUT, "registry"))
const relSources = sources.map((p) => p.replace(`${OUT}/`, ""))
const { checkLicense } = await import("../registry-tools/src/licenses.ts")
let failures = 0
for (const rel of relSources) {
	const content = readFileSync(join(OUT, rel), "utf8")
	for (const issue of checkLicense(rel, content, "free")) {
		console.error(`OSS MIRROR LICENSE: ${issue.file}: ${issue.issue}`)
		failures++
	}
}
if (failures > 0) {
	console.error(`\nOSS MIRROR export FAILED — ${failures} license issue(s)`)
	process.exit(1)
}

const fileCount = execSync(`find ${OUT} -type f | wc -l`, { encoding: "utf8" }).trim()
console.log(
	`oss-mirror: exported ${fileCount} files to dist/oss-mirror (${freeManifests} free manifests, ${relSources.length} sources)`,
)
console.log("oss-mirror: gates PASS — zero pro signatures, all sources MIT-clean")
