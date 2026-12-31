/**
 * Client mirror of tools/registry-tools/src/theme.ts preset metadata.
 * (The full theme engine stays server-side; the site only needs swatches.)
 */
export type PresetId = "obsidian" | "paper" | "sapphire" | "glacier"

export const PRESET_META: Record<PresetId, { label: string; swatch: string; mode: "dark" | "light" }> = {
	obsidian: { label: "Obsidian", swatch: "#06070A", mode: "dark" },
	paper: { label: "Paper", swatch: "#F7F5F0", mode: "light" },
	sapphire: { label: "Sapphire", swatch: "#0B101B", mode: "dark" },
	glacier: { label: "Glacier", swatch: "#EAF3FA", mode: "light" },
}

/** CSS-var deltas per preset (mirrors the Worker's /r/theme.json palettes). */
export function presetPreviewVars(preset: PresetId): Record<string, string> {
	switch (preset) {
		case "paper":
			return {
				"--background": "oklch(0.965 0.008 95)",
				"--foreground": "oklch(0.235 0.005 80)",
				"--card": "oklch(0.982 0.005 95)",
				"--muted-foreground": "oklch(0.52 0.01 80)",
				"--border": "oklch(0.88 0.008 95)",
				// darker accent for accent-colored TEXT on paper (~5:1 contrast)
				"--origami-accent-ink": "oklch(0.42 0.17 268)",
			}
		case "sapphire":
			return {
				"--background": "#070A12",
				"--foreground": "#FAFAFA",
				"--card": "#0B101B",
				"--muted-foreground": "#8E95A5",
				"--border": "rgba(129, 140, 248, 0.16)",
				// darker accent for accent-colored TEXT on paper (~5:1 contrast)
				"--origami-accent-ink": "#818cf8",
			}
		case "glacier":
			return {
				"--background": "oklch(0.972 0.008 230)",
				"--foreground": "oklch(0.25 0.02 250)",
				"--card": "oklch(0.985 0.006 230)",
				"--muted-foreground": "oklch(0.5 0.02 250)",
				"--border": "oklch(0.88 0.015 230)",
				// darker accent for accent-colored TEXT on paper (~5:1 contrast)
				"--origami-accent-ink": "oklch(0.42 0.17 268)",
			}
		default:
			return {
				"--background": "#06070A",
				"--foreground": "#FAFAFA",
				"--card": "#0B0D13",
				"--muted-foreground": "#8E95A5",
				"--border": "rgba(255, 255, 255, 0.08)",
				// darker accent for accent-colored TEXT on paper (~5:1 contrast)
				"--origami-accent-ink": "#818cf8",
			}
	}
}
