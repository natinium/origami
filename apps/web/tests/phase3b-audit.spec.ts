import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

/**
 * Phase 3B audit — the final 5 pro landing pages + catalog surface.
 *
 * Matrix: 8 routes × Desktop(1440×900)/Mobile(390×844) × Light/Dark.
 * Gates per page: 0 console/page errors, 0 horizontal overflow,
 * 0 webgl context losses, 0 critical/serious axe violations.
 * Screenshots: artifacts/phase3b-screenshots/
 *
 * (The full-catalog sweep lives in phase3a-audit.spec.ts, which Phase 3B
 * extended to all 11 preview routes; this spec adds the 3B-specific gates.)
 */

const PHASE3B_PAGES = ["sable-commerce", "orbit-changelog", "veritas-trust", "terra-topography", "foundry-cli"]
const ROUTES = [...PHASE3B_PAGES.map((p) => `/preview/${p}`), "/docs", "/preview/fold-starter"]

const SHOTS = join(process.cwd(), "../../artifacts/phase3b-screenshots")

import { existsSync, mkdirSync } from "node:fs"
import { join } from "node:path"

mkdirSync(SHOTS, { recursive: true })

// Pro page sources are private (gitignored): the public CI checkout builds
// placeholder /preview/<pro> pages without the demos, so demo-dependent tests
// skip there. Shell-level tests (customizer bridge, docs catalog filter) and
// the audit sweep still run everywhere.
const PRO_SOURCES = existsSync(join(process.cwd(), "../../registry/pro/pages/sable-commerce.tsx"))
const CONTEXTS: Array<{ id: "desktop" | "mobile"; width: number; height: number }> = [
	{ id: "desktop", width: 1440, height: 900 },
	{ id: "mobile", width: 390, height: 844 },
]
const MODES: Array<"light" | "dark"> = ["light", "dark"]

async function auditPage(page: import("@playwright/test").Page, route: string, ctxId: string, mode: "light" | "dark") {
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
	await page.waitForTimeout(700)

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

	// 4. axe (critical/serious) — desktop both modes + mobile dark
	if (ctxId === "desktop" || mode === "dark") {
		const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()
		const serious = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious")
		expect(
			serious.map((v) => `${v.id}(${v.nodes.length})`),
			`${route} [${ctxId}/${mode}] axe critical/serious`,
		).toEqual([])
	}

	await page.screenshot({
		path: join(SHOTS, `${route.replace(/\//g, "_") || "root"}-${ctxId}-${mode}.png`),
		fullPage: false,
	})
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

/* --------------------------- 3B interactive gates --------------------------- */

test("phase 3B pages expose their signature sections", async ({ page }) => {
	test.skip(!PRO_SOURCES, "pro page sources are private — demo previews are placeholders on public CI builds")
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto("/preview/sable-commerce", { waitUntil: "networkidle" })
	await expect(page.getByTestId("sable-hero")).toBeVisible()
	await page.goto("/preview/orbit-changelog", { waitUntil: "networkidle" })
	await expect(page.getByTestId("orbit-filter")).toBeVisible()
	await page.goto("/preview/veritas-trust", { waitUntil: "networkidle" })
	await expect(page.getByTestId("veritas-matrix")).toBeVisible()
	await page.goto("/preview/terra-topography", { waitUntil: "networkidle" })
	await expect(page.getByTestId("terra-regions")).toBeVisible()
	await page.goto("/preview/foundry-cli", { waitUntil: "networkidle" })
	await expect(page.getByTestId("foundry-configurator")).toBeVisible()
})

test("sable: finish swatch retunes the hero render and bag math adds up", async ({ page }) => {
	test.skip(!PRO_SOURCES, "pro page sources are private — demo previews are placeholders on public CI builds")
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto("/preview/sable-commerce", { waitUntil: "networkidle" })

	await page.getByTestId("sable-swatch-ink").click()
	await expect(page.getByTestId("sable-hero-add")).toContainText("Ink Nº 04")

	// two adds → drawer subtotal = 2 × price
	await page.getByTestId("sable-hero-add").click()
	await page.getByTestId("sable-bag-drawer").getByRole("button", { name: "Close bag", exact: true }).last().click()
	await page.getByTestId("sable-hero-add").click()
	const subtotal = await page.getByTestId("sable-subtotal").textContent()
	expect(subtotal?.replace(/[^0-9]/g, "")).toBe("748") // 2 × $374
})

test("orbit: fold-tabs filter narrows the release timeline and diff swaps", async ({ page }) => {
	test.skip(!PRO_SOURCES, "pro page sources are private — demo previews are placeholders on public CI builds")
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto("/preview/orbit-changelog", { waitUntil: "networkidle" })

	const before = await page.getByTestId(/orbit-release-/).count()
	expect(before).toBeGreaterThanOrEqual(6)

	await page.getByRole("tab", { name: /CLI/ }).click()
	await page.waitForTimeout(200)
	const after = await page.getByTestId(/orbit-release-/).count()
	expect(after).toBeLessThan(before)

	await page.getByTestId("orbit-diff-pick-v0.9.1").click()
	await expect(page.getByTestId("orbit-diff-card")).toContainText("respectGitignore")
})

test("veritas: evidence dialog opens and assurance badge focuses the matrix", async ({ page }) => {
	test.skip(!PRO_SOURCES, "pro page sources are private — demo previews are placeholders on public CI builds")
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto("/preview/veritas-trust", { waitUntil: "networkidle" })

	await page.getByTestId("veritas-evidence-enc-rest").click()
	await expect(page.getByRole("dialog")).toContainText("AES-256")
	await page.keyboard.press("Escape")

	await page.getByTestId("veritas-badge-hipaa").click()
	await page.waitForTimeout(250)
	await expect(page.getByTestId("veritas-control-hipaa-baa")).toBeVisible()
	const visibleControls = await page.getByTestId(/veritas-control-/).count()
	expect(visibleControls).toBe(2)
})

test("terra: region switcher retunes metrics and sensor bars", async ({ page }) => {
	test.skip(!PRO_SOURCES, "pro page sources are private — demo previews are placeholders on public CI builds")
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto("/preview/terra-topography", { waitUntil: "networkidle" })

	await expect(page.getByTestId("terra-metrics")).toContainText("Solar capture")
	await page.getByTestId("terra-region-boreal").click()
	await expect(page.getByTestId("terra-metrics")).toContainText("Forest carbon")
	await expect(page.getByTestId("terra-sensor-grid")).toBeVisible()
})

test("foundry: configurator command tracks pm, runtime and flags", async ({ page }) => {
	test.skip(!PRO_SOURCES, "pro page sources are private — demo previews are placeholders on public CI builds")
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto("/preview/foundry-cli", { waitUntil: "networkidle" })

	await page.getByTestId("foundry-pm-bun").click()
	await page.getByTestId("foundry-runtime-edge").click()
	await page.getByTestId("foundry-flag-drizzle").check()
	const cmd = await page.getByTestId("foundry-command").textContent()
	expect(cmd).toContain("bunx create-foundry@latest")
	expect(cmd).toContain("--runtime edge")
	expect(cmd).toContain("--drizzle")
	await expect(page.getByTestId("foundry-output")).toContainText("0.8s")
	await expect(page.getByTestId("foundry-dock")).toBeVisible()
})

test("every pro page nav has a working accessible mobile drawer (Escape closes)", async ({ page }) => {
	test.skip(!PRO_SOURCES, "pro page sources are private — demo previews are placeholders on public CI builds")
	await page.setViewportSize({ width: 390, height: 844 })
	// [toggle testid, drawer testid] — the 3A pages use short prefixes
	const navs: Record<string, [string, string]> = {
		"kanso-dev": ["kanso-nav-toggle", "kanso-nav-drawer"],
		"lumina-ai": ["lumina-nav-toggle", "lumina-nav-drawer"],
		"atelier-studio": ["atelier-nav-toggle", "atelier-nav-drawer"],
		"meridian-fintech": ["meridian-fintech-nav-toggle", "meridian-fintech-nav-drawer"],
		"pulse-launch": ["pulse-launch-nav-toggle", "pulse-launch-nav-drawer"],
		"sable-commerce": ["sable-nav-toggle", "sable-nav-drawer"],
		"orbit-changelog": ["orbit-nav-toggle", "orbit-nav-drawer"],
		"veritas-trust": ["veritas-nav-toggle", "veritas-nav-drawer"],
		"terra-topography": ["terra-nav-toggle", "terra-nav-drawer"],
		"foundry-cli": ["foundry-nav-toggle", "foundry-nav-drawer"],
	}
	for (const [slug, [toggle, drawerId]] of Object.entries(navs)) {
		await page.goto(`/preview/${slug}`, { waitUntil: "networkidle" })
		await page.getByTestId(toggle).click()
		const drawer = page.getByTestId(drawerId)
		await expect(drawer).toBeVisible()
		await expect(drawer).toHaveAttribute("role", "dialog")
		await page.keyboard.press("Escape")
		await expect(drawer).toBeHidden()
	}
})

test("customizer postMessage retokens a phase 3B page too", async ({ page }) => {
	test.skip(!PRO_SOURCES, "pro page sources are private — placeholder previews have no preview surface")
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto("/preview/sable-commerce", { waitUntil: "networkidle" })
	// the message can land before the preview's listener hydrates — retry until
	// the retoken applies (mirrors the real customizer bridge, which re-sends)
	await expect(async () => {
		await page.evaluate(() => {
			window.postMessage({ type: "origami-theme", preset: "sapphire", accent: "vermilion", radius: 0.5 }, "*")
		})
		const accent = await page
			.getByTestId("preview-surface")
			.evaluate((el) => getComputedStyle(el).getPropertyValue("--origami-accent").trim())
		expect(accent.toLowerCase()).toBe("#e84d24")
	}).toPass({ timeout: 8000 })
})

test("catalog landing-pages filter narrows to the 11 class-3 items", async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await page.goto("/docs", { waitUntil: "networkidle" })
	await page.getByTestId("catalog-filter-landing").click()
	await page.waitForTimeout(150)
	const items = await page.getByTestId(/catalog-item-/).count()
	expect(items).toBe(11)
	await expect(page.getByTestId("catalog-preview-sable-commerce")).toBeVisible()
})
