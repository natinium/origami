// One-off probe: every freed preview must show real content after hydration.
import { chromium } from "playwright"

const BASE = process.env.PROBE_BASE ?? "http://127.0.0.1:4173"
const ROUTES = [
	"/preview/counter-roll",
	"/preview/fold-tabs",
	"/preview/magnification-dock",
	"/preview/masked-reveal",
	"/preview/paper-grain",
	"/preview/platinum-mesh",
	"/preview/split-compare",
	"/preview/spotlight-card",
	"/preview/refraction-hero",
	"/preview/kinetic-scroll-story",
]
const browser = await chromium.launch({
	args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
})
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
const errors = []
page.on("pageerror", (e) => errors.push("pageerror: " + String(e).slice(0, 160)))
page.on("console", (m) => {
	if (m.type() === "error") errors.push(m.text().slice(0, 160))
})
let bad = 0
for (const r of ROUTES) {
	errors.length = 0
	await page.goto(BASE + r, { waitUntil: "networkidle" })
	await page.waitForTimeout(2500)
	const info = await page.evaluate(() => {
		const el = document.querySelector('[data-testid="preview-surface"]')
		if (!el) return { mounted: false, textLen: 0 }
		const t = (el.innerText ?? "").trim()
		return { mounted: t.length > 20, textLen: t.length }
	})
	const ok = info.mounted && errors.length === 0
	if (!ok) bad++
	console.log(
		`${ok ? "PASS" : "FAIL"} ${r} textChars=${info.textLen} errors=${errors.length ? errors.join(" | ") : "none"}`,
	)
}
await browser.close()
console.log(bad === 0 ? "ALL PREVIEWS MOUNT REAL DEMOS" : `${bad} FAILURES`)
process.exit(bad === 0 ? 0 : 1)
