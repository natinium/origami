import propsJson from "@/generated/component-props.json"
import manifestJson from "@/generated/registry-manifest.json"

export interface ManifestItem {
	name: string
	slug: string
	title: string
	description: string
	tier: "free" | "pro"
	class: 1 | 2 | 3
	category: string
	dependencies: string[]
	registryDependencies: string[]
	controls: Array<{
		key: string
		label: string
		kind: "range" | "select"
		min?: number
		max?: number
		step?: number
		options?: string[]
		default: number | string
	}>
	aiPrompt: string
	hasDemo: boolean
	sourceAvailable: boolean
}

export type PropsTable = Record<string, Array<{ name: string; type: string; optional: boolean; doc: string }>>

export const MANIFEST = manifestJson as { generatedAt: string; items: ManifestItem[] }
export const PROPS_TABLE = propsJson as PropsTable

export const FREE_ITEMS = MANIFEST.items.filter((i) => i.tier === "free")

/**
 * Catalog display set — DE-DUPLICATED by name. Dual-variant Class 2 items
 * (fold-dialog, magnification-dock, fold-tabs) appear twice in the manifests
 * (base + radix style entries) but once in the catalog, keeping the grid at
 * the canonical 31-item count (19 free + 12 pro). Both style variants still
 * install via the CLI (the detail page lists both commands).
 */
const seenNames = new Set<string>()
export const ALL_ITEMS = MANIFEST.items.filter((i) => {
	if (seenNames.has(i.name)) return false
	seenNames.add(i.name)
	return true
})

export const CATEGORIES = [...new Set(MANIFEST.items.map((i) => i.category))].sort()

export function getItem(slug: string): ManifestItem | undefined {
	return MANIFEST.items.find((i) => i.slug === slug)
}

/** All docs routes (used by generateStaticParams). */
export function allSlugs(): string[] {
	return MANIFEST.items.map((i) => i.slug)
}

export const CLI_INSTALL = (item: ManifestItem, pm: "pnpm" | "npm" | "yarn" | "bun" = "pnpm"): string => {
	const add =
		pm === "npm"
			? "npx shadcn@latest add"
			: pm === "yarn"
				? "yarn dlx shadcn@latest add"
				: pm === "bun"
					? "bunx --bun shadcn@latest add"
					: "pnpm dlx shadcn@latest add"
	if (item.tier === "pro") return `${add} @origami-pro/${item.name}`
	const style = item.class === 2 ? " (radix: /r/free/radix)" : ""
	return `${add} @origami/${item.name}${style}`
}
