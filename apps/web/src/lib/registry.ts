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
export const ALL_ITEMS = MANIFEST.items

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
	if (item.tier === "pro") return `${add} @orgami-pro/${item.name}`
	const style = item.class === 2 ? " (radix: /r/free/radix)" : ""
	return `${add} @orgami/${item.name}${style}`
}
