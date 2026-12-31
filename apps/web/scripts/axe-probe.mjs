import AxeBuilder from "@axe-core/playwright"
import { chromium } from "playwright"

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
const page = await context.newPage()
await page.addInitScript(() => document.documentElement.classList.add("dark"))
await page.goto("http://127.0.0.1:4173/preview/foundry-cli", { waitUntil: "networkidle" })
await page.waitForTimeout(700)
const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()
for (const v of results.violations.filter((x) => x.impact === "critical" || x.impact === "serious")) {
	console.log(`\n== ${v.id} (${v.impact}) — ${v.help}`)
	for (const n of v.nodes) {
		console.log("  target:", JSON.stringify(n.target))
		console.log("  summary:", n.failureSummary?.split("\n").slice(0, 4).join(" | "))
		const el = await page.$(n.target[0] ?? "body")
		if (el) {
			const info = await el.evaluate((e) => {
				const cs = getComputedStyle(e)
				return {
					color: cs.color,
					bg: cs.backgroundColor,
					text: (e.textContent ?? "").slice(0, 60),
					fs: cs.fontSize,
					fw: cs.fontWeight,
				}
			})
			console.log("  computed:", JSON.stringify(info))
		}
	}
}
await browser.close()
