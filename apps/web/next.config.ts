import type { NextConfig } from "next"

// Proven-safe static export config (Spike 1 evidence):
// - cacheComponents / partialPrefetching REMOVED (CNA 16.5.3 defaults break output:'export')
// - turbopack.rules CSS loader is how the v4.3.3+ scaffold wires Tailwind (no postcss.config.mjs)
const nextConfig: NextConfig = {
	output: "export",
	images: {
		unoptimized: true,
	},
	turbopack: {
		rules: {
			"*.css": {
				loaders: ["@tailwindcss/turbopack"],
				as: "*.css",
			},
		},
	},
}

export default nextConfig
