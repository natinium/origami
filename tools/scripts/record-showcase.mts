#!/usr/bin/env node
/**
 * Origami showcase recorder (Phase 3B).
 *
 * Captures clean, deterministic launch media for the Day-1 social queue:
 *   artifacts/launch-clips/<slug>.webm     10–12 s video clips (desktop)
 *   artifacts/launch-clips/<slug>-posters/{light,dark}.png  hi-res posters
 *
 * Targets the LOCAL preview stack (`pnpm serve` → http://localhost:8787).
 * Determinism: fixed viewport, fixed scroll choreography with fixed dwell
 * times, no network-dependent content, first-paint settled before capture.
 *
 * Usage:
 *   node tools/scripts/record-showcase.mts [--base-url http://localhost:8787]
 *                                          [--only ribbed-glass,kanso-dev]
 *                                          [--clips-only | --posters-only]
 *
 * Requires a server already running at --base-url (the script exits with a
 * clear message if it cannot reach one). Playwright browsers: `pnpm exec
 * playwright install chromium` once per machine.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { chromium } from "playwright"

const ROOT = process.cwd()
if (!existsSync(join(ROOT, "pnpm-workspace.yaml"))) {
	console.error("record-showcase.mts must run from the monorepo root")
	process.exit(1)
}

const args = process.argv.slice(2)
const arg = (name: string, fallback: string) => {
	const i = args.indexOf(`--${name}`)
	return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}
const BASE = arg("base-url", "http://localhost:8787")
const OUT = join(ROOT, "artifacts/launch-clips")
mkdirSync(OUT, { recursive: true })

const onlyArg = arg("only", "")
const only = onlyArg ? new Set(onlyArg.split(",").map((s) => s.trim())) : null
const clipsOnly = args.includes("--clips-only")
const postersOnly = args.includes("--posters-only")

interface Target {
	slug: string
	route: string
	/** seconds to dwell at each scroll stop */
	choreography: number[]
}

/** Flagship launch items — calm engineer-to-engineer material, no hype. */
const TARGETS: Target[] = [
	{ slug: "ribbed-glass", route: "/docs/ribbed-glass", choreography: [2.2, 2.2, 2.2, 2.4, 2.4] },
	{ slug: "bayer-dither", route: "/docs/bayer-dither", choreography: [2.2, 2.4, 2.2, 2.4, 2.2] },
	{ slug: "kanso-dev", route: "/preview/kanso-dev", choreography: [2.4, 2.4, 2.4, 2.4, 2.6] },
	{ slug: "atelier-studio", route: "/preview/atelier-studio", choreography: [2.4, 2.4, 2.4, 2.6, 2.6] },
	{ slug: "terra-topography", route: "/preview/terra-topography", choreography: [2.6, 2.6, 2.4, 2.4, 2.6] },
]

const list = TARGETS.filter((t) => !only || only.has(t.slug))
if (list.length === 0) {
	console.error(`no targets selected (available: ${TARGETS.map((t) => t.slug).join(", ")})`)
	process.exit(1)
}

// reachability check — fail fast with an actionable message
async function assertServer() {
	try {
		const res = await fetch(BASE, { method: "GET", signal: AbortSignal.timeout(4000) })
		if (!res.ok) throw new Error(String(res.status))
	} catch (err) {
		console.error(
			`no server reachable at ${BASE} — start it first:\n  pnpm serve   # seeds local KV + wrangler dev on :8787`,
		)
		process.exit(1)
	}
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function recordClip(target: Target) {
	const browser = await chromium.launch({
		args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-gpu-sandbox"],
	})
	const context = await browser.newContext({
		viewport: { width: 1440, height: 900 },
		deviceScaleFactor: 1,
		recordVideo: { dir: join(OUT), size: { width: 1440, height: 900 } },
	})
	const page = await context.newPage()
	await page.goto(`${BASE}${target.route}`, { waitUntil: "networkidle" })
	await page.waitForTimeout(1200) // first-paint settle (entrances, shader init)

	const max = await page.evaluate(() => Math.max(1, document.documentElement.scrollHeight - window.innerHeight))
	const stops = target.choreography.length
	for (let i = 0; i < stops; i++) {
		await page.evaluate(
			(p) => {
				const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
				window.scrollTo({ top: max * p, behavior: "instant" })
			},
			i / (stops - 1 || 1),
		)
		await page.waitForTimeout(Math.round(target.choreography[i] * 1000))
	}

	const video = page.video()
	await context.close()
	if (video) {
		const path = await video.path()
		const { renameSync } = await import("node:fs")
		const dest = join(OUT, `${target.slug}.webm`)
		renameSync(path, dest)
		console.log(`clip: artifacts/launch-clips/${target.slug}.webm`)
	}
	await browser.close()
}

async function capturePosters(target: Target) {
	const browser = await chromium.launch({
		args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-gpu-sandbox"],
	})
	const dir = join(OUT, `${target.slug}-posters`)
	mkdirSync(dir, { recursive: true })
	for (const mode of ["light", "dark"] as const) {
		const context = await browser.newContext({
			viewport: { width: 1440, height: 900 },
			deviceScaleFactor: 2, // hi-res posters
		})
		const page = await context.newPage()
		await page.addInitScript((m) => {
			if (document.readyState === "loading") {
				document.addEventListener(
					"DOMContentLoaded",
					() => document.documentElement.classList.toggle("dark", m === "dark"),
					{ once: true },
				)
			} else {
				document.documentElement.classList.toggle("dark", m === "dark")
			}
		}, mode)
		await page.goto(`${BASE}${target.route}`, { waitUntil: "networkidle" })
		await page.waitForTimeout(1400)
		await page.screenshot({ path: join(dir, `${mode}.png`) })
		await context.close()
		console.log(`poster: artifacts/launch-clips/${target.slug}-posters/${mode}.png`)
	}
	await browser.close()
}

await assertServer()
console.log(`recording ${list.length} target(s) from ${BASE} → artifacts/launch-clips/`)
const t0 = Date.now()
for (const t of list) {
	if (!postersOnly) await recordClip(t)
	if (!clipsOnly) await capturePosters(t)
}
writeFileSync(
	join(OUT, "manifest.json"),
	JSON.stringify({ base: BASE, recordedAt: new Date().toISOString(), targets: list.map((t) => t.slug) }, null, 2),
)
console.log(`done in ${Math.round((Date.now() - t0) / 1000)}s — media ready for the Day-1 queue`)
