import { defineConfig } from "@playwright/test"

export default defineConfig({
	testDir: "tests",
	fullyParallel: true,
	// CI runners (2 workers, cold cache, software WebGL) hydrate the
	// statically exported preview pages much slower than a dev machine —
	// retry once per test and give expect() 10s before giving up.
	retries: process.env.CI ? 2 : 0,
	expect: { timeout: 10_000 },
	use: {
		baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:4173",
		viewport: { width: 1280, height: 720 },
	},
	webServer: {
		command: "node scripts/serve.mjs out 4173",
		url: "http://127.0.0.1:4173",
		reuseExistingServer: true,
		timeout: 15_000,
	},
})
