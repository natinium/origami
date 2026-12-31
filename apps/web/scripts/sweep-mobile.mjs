import { chromium } from "playwright"

// sweep ALL preview routes + docs at 390×844 and report the first overflowing
// element per page — used to batch-fix mobile overflow before the full matrix
const routes = [
	"/",
	"/docs",
	"/setup",
	"/preview/fold-starter",
	"/preview/kanso-dev",
	"/preview/lumina-ai",
	"/preview/atelier-studio",
	"/preview/meridian-fintech",
	"/preview/pulse-launch",
	"/preview/sable-commerce",
	"/preview/orbit-changelog",
	"/preview/veritas-trust",
	"/preview/terra-topography",
	"/preview/foundry-cli",
]

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
const page = await context.newPage()

for (const route of routes) {
	await page.goto(`http://127.0.0.1:4173${route}`, { waitUntil: "networkidle" })
	await page.waitForTimeout(500)
	const res = await page.evaluate(() => {
		const overflow = document.documentElement.scrollWidth - window.innerWidth
		if (overflow <= 1) return null
		const out = []
		for (const el of document.querySelectorAll("*")) {
			const r = el.getBoundingClientRect()
			if (r.right > window.innerWidth + 1 && r.width > 0) {
				out.push({
					tag: el.tagName,
					testid: el.getAttribute("data-testid") ?? "",
					text: (el.textContent ?? "").trim().slice(0, 36),
					min: Math.round(r.width),
				})
				if (out.length >= 3) break
			}
		}
		return { overflow, out }
	})
	console.log(route, res ? `OVERFLOW +${res.overflow}px` : "ok", res ? JSON.stringify(res.out) : "")
}
await browser.close()
