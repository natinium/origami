import { defineConfig } from "@playwright/test"

export default defineConfig({
	testDir: "tests",
	fullyParallel: true,
	retries: 0,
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
