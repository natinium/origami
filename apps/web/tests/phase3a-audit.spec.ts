import { existsSync, mkdirSync } from "node:fs"
import { join } from "node:path"
import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

/**
 * Phase 3A full visual + a11y + WebGL audit — extended in Phase 3B to the
 * complete 11-route preview catalog (10 pro pages + fold-starter), then to
 * the full 12-pro-item catalog (pro primitives refraction-hero and
 * kinetic-scroll-story ship real demos too).
 *
 * Matrix: 24 routes × Desktop(1440×900)/Mobile(390×844) × Light/Dark
 * (12 pro previews + 8 free primitive previews + fold-starter + docs set).
 * Gates per page: 0 console/page errors, 0 horizontal overflow,
 * 0 webgl context losses, 0 critical/serious axe violations.
 * Screenshots: artifacts/phase3a-screenshots/
 */

const PRO_PAGES = [
	"kanso-dev",
	"lumina-ai",
	"atelier-studio",
	"meridian-fintech",
	"pulse-launch",
	"sable-commerce",
	"orbit-changelog",
	"veritas-trust",
	"terra-topography",
	"foundry-cli",
	// pro primitives (class 1) — live demos wired via PRO_PAGE_DEMOS
	"refraction-hero",
	"kinetic-scroll-story",
	// free primitive previews — the DEMOS-map wiring regression lock
	"counter-roll",
	"fold-tabs",
	"magnification-dock",
	"masked-reveal",
	"paper-grain",
	"platinum-mesh",
	"split-compare",
	"spotlight-card",
]
const ROUTES = [
	"/",
	"/docs",
	"/setup",
	"/docs/platinum-mesh",
	"/docs/paper-grain",
	"/docs/spotlight-card",
	"/docs/split-compare",
	"/docs/masked-reveal",
	"/docs/counter-roll",
	"/docs/magnification-dock",
	"/docs/fold-tabs",
	...PRO_PAGES.map((p) => `/preview/${p}`),
	"/preview/fold-starter",
]

const SHOTS = join(process.cwd(), "../../artifacts/phase3a-screenshots")
mkdirSync(SHOTS, { recursive: true })

// Pro page sources are private (gitignored): the public CI checkout builds
// placeholder /preview/<pro> pages without the demos, so demo-dependent tests
// skip there. The founder checkout (and a future private repo) runs them all.
const PRO_SOURCES = existsSync(join(process.cwd(), "../../registry/pro/pages/sable-commerce.tsx"))

const CONTEXTS: Array<{ id: "desktop" | "mobile"; width: number; height: number }> = [
	{ id: "desktop", width: 1440, height: 900 },
	{ id: "mobile", width: 390, height: 844 },
]
const MODES: Array<"light" | "dark"> = ["light", "dark"]

async function auditPage(
	page: import("@playwright/test").Page,
	route: string,
	ctxId: string,
	mode: "light" | "dark",
	shot = true,
) {
	const errors: string[] = []
	page.on("console", (msg) => {
		if (msg.type() === "error") errors.push(msg.text())
	})
	page.on("pageerror", (err) => errors.push(String(err)))

	await page.addInitScript((m) => {
		const applyMode = () => document.documentElement?.classList.toggle("dark", m === "dark")
		if (document.readyState === "loading") {
			document.addEventListener("DOMContentLoaded", applyMode, { once: true })
		} else {
			applyMode()
		}
		window.addEventListener("webglcontextlost", () => {
			;(window as unknown as { __origamiCtxLoss?: number }).__origamiCtxLoss =
				((window as unknown as { __origamiCtxLoss?: number }).__origamiCtxLoss ?? 0) + 1
		})
	}, mode)

	await page.goto(route, { waitUntil: "networkidle" })
	await page.waitForTimeout(700) // settle entrances (gsap/motion)

	// 1. console/page errors
	expect(errors, `${route} [${ctxId}/${mode}] console errors: ${errors.join(" | ")}`).toEqual([])

	// 2. horizontal overflow
	const overflow = await page.evaluate(() => ({
		scroll: document.documentElement.scrollWidth,
		inner: window.innerWidth,
	}))
	expect(
		overflow.scroll,
		`${route} [${ctxId}/${mode}] horizontal overflow: scrollWidth ${overflow.scroll} > ${overflow.inner}`,
	).toBeLessThanOrEqual(overflow.inner + 1)

	// 3. webgl context losses
	const ctxLoss = await page.evaluate(() => (window as unknown as { __origamiCtxLoss?: number }).__origamiCtxLoss ?? 0)
	expect(ctxLoss, `${route} [${ctxId}/${mode}] webgl context losses`).toBe(0)

	// 4. axe (critical/serious) — every route desktop both modes, mobile dark
	if (ctxId === "desktop" || mode === "dark") {
		const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()
		const serious = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious")
		expect(
			serious.map((v) => `${v.id}(${v.nodes.length})`),
			`${route} [${ctxId}/${mode}] axe critical/serious`,
		).toEqual([])
	}

	if (shot) {
		await page.screenshot({
			path: join(SHOTS, `${route.replace(/\//g, "_") || "root"}-${ctxId}-${mode}.png`),
			fullPage: false,
		})
	}
}

test.describe.configure({ mode: "serial" })

for (const ctx of CONTEXTS) {
	for (const mode of MODES) {
		for (const route of ROUTES) {
			test(`${route} [${ctx.id}/${mode}]`, async ({ page }) => {
				await page.setViewportSize({ width: ctx.width, height: ctx.height })
				await auditPage(page, route, ctx.id, mode)
			})
		}
	}
}

test("pro preview pages expose their section testids", async ({ page }) => {
	test.skip(!PRO_SOURCES, "pro page sources are private — demo previews are placeholders on public CI builds")
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto("/preview/kanso-dev", { waitUntil: "networkidle" })
	await expect(page.getByTestId("kanso-drift-terminal")).toBeVisible()
	await page.goto("/preview/lumina-ai", { waitUntil: "networkidle" })
	await expect(page.getByTestId("lumina-trace")).toBeVisible()
	await page.goto("/preview/atelier-studio", { waitUntil: "networkidle" })
	await expect(page.getByTestId("atelier-hero")).toBeVisible()
	await page.goto("/preview/meridian-fintech", { waitUntil: "networkidle" })
	await expect(page.getByTestId("meridian-calculator")).toBeVisible()
	await page.goto("/preview/pulse-launch", { waitUntil: "networkidle" })
	await expect(page.getByTestId("pulse-claim")).toBeVisible()
	await page.goto("/preview/sable-commerce", { waitUntil: "networkidle" })
	await expect(page.getByTestId("sable-hero")).toBeVisible()
	await page.goto("/preview/orbit-changelog", { waitUntil: "networkidle" })
	await expect(page.getByTestId("orbit-timeline")).toBeVisible()
	await page.goto("/preview/veritas-trust", { waitUntil: "networkidle" })
	await expect(page.getByTestId("veritas-sla")).toBeVisible()
	await page.goto("/preview/terra-topography", { waitUntil: "networkidle" })
	await expect(page.getByTestId("terra-hero")).toBeVisible()
	await page.goto("/preview/foundry-cli", { waitUntil: "networkidle" })
	await expect(page.getByTestId("foundry-bench")).toBeVisible()
})

test("customizer iframe live-retokens the preview via postMessage", async ({ page }) => {
	test.skip(!PRO_SOURCES, "pro page sources are private — placeholder previews have no preview surface")
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto("/preview/kanso-dev")
	await page.evaluate(() => {
		window.postMessage({ type: "origami-theme", preset: "sapphire", accent: "vermilion", radius: 0.5 }, "*")
	})
	await expect(page.getByTestId("preview-surface")).toHaveAttribute("data-preset", "sapphire")
	const accent = await page
		.getByTestId("preview-surface")
		.evaluate((el) => getComputedStyle(el).getPropertyValue("--origami-accent").trim())
	expect(accent.toLowerCase()).toBe("#e84d24")
})
