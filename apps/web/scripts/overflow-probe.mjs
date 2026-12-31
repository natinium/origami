import { chromium } from "playwright"

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
const page = await context.newPage()
await page.goto("http://127.0.0.1:4173/preview/orbit-changelog", { waitUntil: "networkidle" })
await page.waitForTimeout(800)
const offenders = await page.evaluate(() => {
	const section = document.querySelector('[data-testid="orbit-timeline"]')
	const widest = []
	for (const el of section.querySelectorAll("*")) {
		const probe = el.cloneNode(true)
		probe.style.width = "min-content"
		probe.style.position = "absolute"
		probe.style.visibility = "hidden"
		document.body.appendChild(probe)
		const w = Math.round(probe.getBoundingClientRect().width)
		probe.remove()
		if (w > -1)
			widest.push({
				tag: el.tagName,
				testid: el.getAttribute("data-testid") ?? "",
				min: w,
				text: (el.textContent ?? "").trim().slice(0, 44),
			})
	}
	return widest.slice(0, 12)
})
const _unused = await page.evaluate(() => {
	const out = []
	for (const el of document.querySelectorAll("*")) {
		const r = el.getBoundingClientRect()
		if (r.right > 391 && r.width > 0) {
			out.push({
				tag: el.tagName,
				testid: el.getAttribute("data-testid") ?? "",
				cls: (el.className ?? "").toString().slice(0, 50),
				text: (el.textContent ?? "").trim().slice(0, 40),
				right: Math.round(r.right),
				width: Math.round(r.width),
			})
		}
	}
	return out.slice(0, 20)
})
console.log(JSON.stringify(offenders, null, 1))
await browser.close()
