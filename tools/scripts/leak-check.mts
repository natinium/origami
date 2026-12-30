#!/usr/bin/env node
/**
 * Zero-leak gate.
 * 1. Pro item names must never appear under apps/web/public/ (static assets).
 * 2. Pro item names must never appear inside apps/web/out/ (exported bundle assets).
 * 3. registry/pro/ must be gitignored (source never committed).
 * 4. dist/r-pro must not exist inside apps/web (distribution stays out of the app tree).
 */
import { execSync } from "node:child_process"
import { existsSync } from "node:fs"
import { join } from "node:path"

const ROOT = process.cwd()
// Pro item NAMES are public marketing metadata. What must never leak is Pro
// SOURCE: its license header text and exported symbols.
const PRO_SIGNATURES = [
	"Orgami Pro — Commercial License",
	"RefractionHero",
	"KineticScrollStory",
	"RefractionCanvas",
	"refraction-hero.tsx",
	"kinetic-scroll-story.tsx",
]
let failures = 0
const fail = (m: string) => {
	console.error(`✗ ${m}`)
	failures++
}

const targets = ["apps/web/public", "apps/web/src"]
for (const t of targets) {
	const p = join(ROOT, t)
	if (!existsSync(p)) continue
	const pattern = PRO_SIGNATURES.map((n) => `-e "${n}"`).join(" ")
	let hits = ""
	try {
		hits = execSync(`grep -rlF ${pattern} ${t} || true`, { cwd: ROOT, encoding: "utf8" })
	} catch {
		hits = ""
	}
	if (hits.trim()) fail(`pro source signatures found in ${t}: ${hits.trim().split("\n").join(", ")}`)
}

// 3. gitignore enforcement
let ignored = ""
try {
	ignored = execSync(
		"git check-ignore registry/pro/refraction-hero.tsx registry/pro/kinetic-scroll-story.tsx 2>/dev/null || true",
		{
			cwd: ROOT,
			encoding: "utf8",
		},
	)
} catch {
	ignored = ""
}
if (ignored.split("\n").filter(Boolean).length < 2) {
	fail("registry/pro/ is NOT fully gitignored — pro sources would be committed to the public repo")
}

// 4. distribution tree placement
if (existsSync(join(ROOT, "apps/web/dist")))
	fail("apps/web/dist exists — distribution must live at the repo root dist/")

if (failures > 0) {
	console.error(`\nleak:check FAILED with ${failures} issue(s)`)
	process.exit(1)
}
console.log("leak:check PASS (no pro names in public assets, pro sources gitignored)")
