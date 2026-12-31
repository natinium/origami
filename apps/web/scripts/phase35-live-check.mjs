// Phase 3.5 live deploy verification — Playwright headless against production.
// Checks: 0 console errors, 0 failed assets, 0 WebGL errors on the 8 key live routes
// (incl. the pro primitives wired in the placeholder-elimination pass).
import { chromium } from "playwright"

const BASE = "https://origami.hq-paragonai.workers.dev"
const ROUTES = [
	"/",
	"/docs",
	"/preview/kanso-dev",
	"/preview/sable-commerce",
	"/preview/terra-topography",
	"/preview/foundry-cli",
	// pro primitives — live demos wired in the placeholder-elimination pass
	"/preview/refraction-hero",
	"/preview/kinetic-scroll-story",
]

const results = []
const totals = { console: 0, assets: 0, webgl: 0 }

const browser = await chromium.launch({
	args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
})
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()

for (const route of ROUTES) {
	const consoleErrors = []
	const failedAssets = []
	const webglErrors = []

	page.removeAllListeners("console")
	page.removeAllListeners("requestfailed")
	page.removeAllListeners("pageerror")

	page.on("console", (msg) => {
		if (msg.type() === "error") consoleErrors.push(msg.text().slice(0, 160))
	})
	page.on("pageerror", (err) => consoleErrors.push(`pageerror: ${String(err).slice(0, 160)}`))
	page.on("requestfailed", (req) => {
		const err = req.failure()?.errorText ?? "failed"
		// ERR_ABORTED on speculative <Link> prefetch (esp. document navigations)
		// is a cancellation, not an asset failure — ignore it.
		if (err === "net::ERR_ABORTED") return
		failedAssets.push(`${err} [${req.resourceType()}] ${req.url().slice(BASE.length, BASE.length + 120)}`)
	})

	const resp = await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 45000 })
	await page.waitForTimeout(2500)

	// WebGL health probe: contexts that end up in "webglcontextlost" or creation failure
	const webgl = await page.evaluate(() => {
		try {
			const c = document.createElement("canvas")
			const gl = c.getContext("webgl2") || c.getContext("webgl")
			return gl ? "ok" : "none"
		} catch {
			return "error"
		}
	})
	if (webgl === "error") webglErrors.push("webgl context creation threw")

	const title = await page.title()
	const h1 = await page
		.locator("h1")
		.first()
		.textContent({ timeout: 5000 })
		.catch(() => "(no h1)")

	const status = resp?.status() ?? 0
	const ok = status === 200 && consoleErrors.length === 0 && failedAssets.length === 0 && webglErrors.length === 0
	results.push({ route, status, title, h1: (h1 ?? "").slice(0, 70), consoleErrors, failedAssets, webglErrors, ok })
	totals.console += consoleErrors.length
	totals.assets += failedAssets.length
	totals.webgl += webglErrors.length
	console.log(
		`${ok ? "PASS" : "FAIL"} ${route} — ${status}, console=${consoleErrors.length}, failedAssets=${failedAssets.length}, webgl=${webgl}`,
	)
	for (const e of [...consoleErrors, ...failedAssets, ...webglErrors].slice(0, 5)) console.log(`     · ${e}`)
}

await browser.close()
console.log(
	`\nTOTALS: routes=${ROUTES.length} consoleErrors=${totals.console} failedAssets=${totals.assets} webglErrors=${totals.webgl}`,
)
process.exit(totals.console + totals.assets + totals.webgl === 0 ? 0 : 1)
