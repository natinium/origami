/**
 * Origami theme engine — single source for the four signature presets, shared by
 * the Worker (`/r/theme.json` dynamic registry:theme) and the web customizer.
 *
 * Dual signature modes (PRD §3.1):
 *  - "Obsidian Fold" (dark default): matte obsidian #06070A, #0B0D13 panels,
 *    bone #FAFAFA text, muted #8E95A5, 1px specular borders.
 *  - "Archival Paper" (light): warm unbleached paper in OKLCH, charcoal ink.
 * Plus two shader-forward variants: "Sapphire" (dark blue-tinted) and
 * "Glacier" (light icy).
 *
 * cssVars.theme keys are DASHLESS (Spike 5: `var(----x)` quad-dash bug).
 * Custom brand keys therefore use `origami-*`, never `--origami-*`.
 */

export type PresetId = "obsidian" | "paper" | "sapphire" | "glacier"
export type AccentId = "sapphire" | "vermilion" | "platinum"

export const PRESET_IDS: PresetId[] = ["obsidian", "paper", "sapphire", "glacier"]
export const ACCENT_IDS: AccentId[] = ["sapphire", "vermilion", "platinum"]

interface Palette {
	mode: "dark" | "light"
	background: string
	foreground: string
	card: string
	popover: string
	secondary: string
	muted: string
	mutedForeground: string
	accentSurface: string
	border: string
	input: string
}

const PALETTES: Record<PresetId, Palette> = {
	obsidian: {
		mode: "dark",
		background: "#06070A",
		foreground: "#FAFAFA",
		card: "#0B0D13",
		popover: "#0B0D13",
		secondary: "#14161D",
		muted: "#14161D",
		mutedForeground: "#8E95A5",
		accentSurface: "#14161D",
		border: "rgba(255, 255, 255, 0.08)",
		input: "rgba(255, 255, 255, 0.10)",
	},
	paper: {
		mode: "light",
		background: "oklch(0.965 0.008 95)",
		foreground: "oklch(0.235 0.005 80)",
		card: "oklch(0.982 0.005 95)",
		popover: "oklch(0.982 0.005 95)",
		secondary: "oklch(0.94 0.008 95)",
		muted: "oklch(0.94 0.008 95)",
		mutedForeground: "oklch(0.52 0.01 80)",
		accentSurface: "oklch(0.94 0.008 95)",
		border: "oklch(0.88 0.008 95)",
		input: "oklch(0.86 0.01 95)",
	},
	sapphire: {
		mode: "dark",
		background: "#070A12",
		foreground: "#FAFAFA",
		card: "#0B101B",
		popover: "#0B101B",
		secondary: "#101728",
		muted: "#101728",
		mutedForeground: "#8E95A5",
		accentSurface: "#101728",
		border: "rgba(129, 140, 248, 0.16)",
		input: "rgba(129, 140, 248, 0.20)",
	},
	glacier: {
		mode: "light",
		background: "oklch(0.972 0.008 230)",
		foreground: "oklch(0.25 0.02 250)",
		card: "oklch(0.985 0.006 230)",
		popover: "oklch(0.985 0.006 230)",
		secondary: "oklch(0.945 0.01 230)",
		muted: "oklch(0.945 0.01 230)",
		mutedForeground: "oklch(0.5 0.02 250)",
		accentSurface: "oklch(0.945 0.01 230)",
		border: "oklch(0.88 0.015 230)",
		input: "oklch(0.86 0.015 230)",
	},
}

const ACCENTS: Record<AccentId, { hex: string; ring: string; fg: string }> = {
	sapphire: { hex: "#818CF8", ring: "#38BDF8", fg: "#06070A" },
	vermilion: { hex: "#E84D24", ring: "#F97316", fg: "#FFFFFF" },
	platinum: { hex: "#E4E4E7", ring: "#A1A1AA", fg: "#06070A" },
}

export const DEFAULT_RADIUS = 0.625

export interface ThemeQuery {
	preset: PresetId
	accent: AccentId
	/** radius in rem, clamped to [0, 1.25] */
	radius: number
}

export function parseThemeQuery(input: Record<string, string | undefined>): ThemeQuery {
	const preset = PRESET_IDS.includes(input.preset as PresetId) ? (input.preset as PresetId) : "obsidian"
	const accent = ACCENT_IDS.includes(input.accent as AccentId) ? (input.accent as AccentId) : "sapphire"
	const rawRadius = Number.parseFloat(input.radius ?? "")
	const radius = Number.isFinite(rawRadius) ? Math.min(1.25, Math.max(0, rawRadius)) : DEFAULT_RADIUS
	return { preset, accent, radius }
}

/** Emitted registry:theme item — installable via `shadcn add …/r/theme.json?…` */
export function buildThemeItem(query: ThemeQuery): Record<string, unknown> {
	const p = PALETTES[query.preset]
	const a = ACCENTS[query.accent]
	const dark = p.mode === "dark"
	const light = {
		background: dark ? "#FFFFFF" : p.background,
		foreground: dark ? "#09090B" : p.foreground,
		card: dark ? "#FFFFFF" : p.card,
		popover: dark ? "#FFFFFF" : p.popover,
		primary: dark ? a.hex : p.foreground,
		"primary-foreground": dark ? a.fg : "#FAFAFA",
		secondary: dark ? "oklch(0.96 0 0)" : p.secondary,
		"secondary-foreground": dark ? "oklch(0.205 0 0)" : p.foreground,
		muted: dark ? "oklch(0.97 0 0)" : p.muted,
		"muted-foreground": dark ? "oklch(0.556 0 0)" : p.mutedForeground,
		accent: dark ? "oklch(0.96 0 0)" : p.accentSurface,
		"accent-foreground": dark ? "oklch(0.205 0 0)" : p.foreground,
		destructive: "oklch(0.577 0.245 27.325)",
		border: dark ? "oklch(0.922 0 0)" : p.border,
		input: dark ? "oklch(0.922 0 0)" : p.input,
		ring: a.ring,
	}
	const darkTheme = {
		background: p.background,
		foreground: p.foreground,
		card: p.card,
		popover: p.popover,
		primary: dark ? p.foreground : a.hex,
		"primary-foreground": dark ? "#06070A" : a.fg,
		secondary: p.secondary,
		"secondary-foreground": p.foreground,
		muted: p.muted,
		"muted-foreground": p.mutedForeground,
		accent: p.accentSurface,
		"accent-foreground": p.foreground,
		destructive: "oklch(0.704 0.191 22.216)",
		border: p.border,
		input: p.input,
		ring: a.ring,
	}
	return {
		$schema: "https://ui.shadcn.com/schema/registry-item.json",
		name: "origami-theme",
		type: "registry:theme",
		title: `Origami Theme — ${query.preset} / ${query.accent}`,
		description: `Origami ${query.preset} preset with ${query.accent} accent at ${query.radius}rem radius. Dual signature mode (Obsidian Fold / Archival Paper).`,
		cssVars: {
			theme: {
				radius: `${query.radius}rem`,
				"origami-accent": a.hex,
				"origami-accent-ring": a.ring,
			},
			light,
			dark: darkTheme,
		},
	}
}

/** Landing-page shader/theme switcher options (CSS var deltas applied client-side). */
export function presetPreviewVars(preset: PresetId): Record<string, string> {
	const p = PALETTES[preset]
	return {
		"--background": p.background,
		"--foreground": p.foreground,
		"--card": p.card,
		"--border": p.border,
	}
}
