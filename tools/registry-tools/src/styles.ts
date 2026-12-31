/**
 * Style mapping for the Pro registry URL space (PRD §4.2.4):
 *   /r/pro/styles/{style}/{name}.json where
 *   style radix* | new-york* | default → "radix", else → "base".
 *
 * Verified behavior contract (Spike 3): the worker maps the URL to a KV key and
 * never redirects; this module is the single source of that mapping.
 */

export type ResolvedStyle = "base" | "radix"

const RADIX_STYLE_PREFIXES = ["radix", "new-york", "default"]

export function resolveStyle(style: string): ResolvedStyle {
	const s = style.toLowerCase()
	for (const prefix of RADIX_STYLE_PREFIXES) {
		if (s === prefix || s.startsWith(`${prefix}-`)) return "radix"
	}
	return "base"
}

/** Canonical URL forms the Worker serves. Flat = base default (shadcn components.json form). */
export function proRegistryUrls(baseUrl: string, name: string): string[] {
	return [
		`${baseUrl}/r/pro/${name}.json`,
		`${baseUrl}/r/pro/base/${name}.json`,
		`${baseUrl}/r/pro/radix/${name}.json`,
		`${baseUrl}/r/pro/styles/origami-base/${name}.json`,
		`${baseUrl}/r/pro/styles/origami-radix/${name}.json`,
		`${baseUrl}/r/pro/styles/new-york/${name}.json`,
	]
}
