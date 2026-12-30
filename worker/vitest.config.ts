import { cloudflareTest } from "@cloudflare/vitest-plugin"
import { defineConfig } from "vitest/config"

export default defineConfig({
	plugins: [
		cloudflareTest({
			wrangler: { configPath: "./wrangler.jsonc" },
			miniflare: {
				// test-only bindings (wrangler.jsonc intentionally carries no secrets)
				bindings: {
					POLAR_WEBHOOK_SECRET: "whsec_b3JnYW1pLXRlc3Qtc2VjcmV0LTMyLWJ5dGVzLXg=",
				},
				kvNamespaces: { REGISTRY_KV: "test-registry-kv" },
			},
		}),
	],
	test: {
		include: ["test/**/*.spec.ts"],
	},
})
