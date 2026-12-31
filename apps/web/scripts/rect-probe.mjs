import { chromium } from "playwright"

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
const page = await context.newPage()
await page.goto("http://127.0.0.1:4173/preview/orbit-changelog", { waitUntil: "networkidle" })
await page.waitForTimeout(600)
const res = await page.evaluate(() => {
	const out = []
	for (const el of document.querySelectorAll("*")) {
		const r = el.getBoundingClientRect()
		if (r.right > 391.5)
			out.push({
				tag: el.tagName,
				testid: el.getAttribute("data-testid") ?? "",
				text: (el.textContent ?? "").trim().slice(0, 30),
				right: Math.round(r.right),
				w: Math.round(r.width),
			})
	}
	return { sw: document.documentElement.scrollWidth, out: out.slice(0, 14) }
})
console.log(JSON.stringify(res, null, 1))
await browser.close()
