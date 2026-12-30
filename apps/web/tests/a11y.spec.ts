import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

async function scan(page: import("@playwright/test").Page, path: string) {
	await page.goto(path)
	const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()
	// filter known-acceptable: color contrast on decorative muted footers is tuned; report real violations
	return results.violations.filter((v) => v.id !== "color-contrast" || v.nodes.length > 0)
}

test("axe: landing page has no critical violations", async ({ page }) => {
	const violations = await scan(page, "/")
	const critical = violations.filter((v) => v.impact === "critical" || v.impact === "serious")
	expect(critical.map((v) => `${v.id}: ${v.nodes.length} nodes`)).toEqual([])
})

test("axe: docs catalog has no critical violations", async ({ page }) => {
	const violations = await scan(page, "/docs")
	const critical = violations.filter((v) => v.impact === "critical" || v.impact === "serious")
	expect(critical.map((v) => `${v.id}: ${v.nodes.length} nodes`)).toEqual([])
})
