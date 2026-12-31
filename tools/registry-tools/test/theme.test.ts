import { describe, expect, it } from "vitest"
import { buildThemeItem, parseThemeQuery, presetPreviewVars } from "../src/theme"

describe("parseThemeQuery", () => {
	it("defaults to obsidian/sapphire/0.625", () => {
		expect(parseThemeQuery({})).toEqual({ preset: "obsidian", accent: "sapphire", radius: 0.625 })
	})
	it("clamps radius into [0, 1.25]", () => {
		expect(parseThemeQuery({ radius: "99" }).radius).toBe(1.25)
		expect(parseThemeQuery({ radius: "-2" }).radius).toBe(0)
		expect(parseThemeQuery({ radius: "0.75" }).radius).toBe(0.75)
	})
	it("rejects unknown presets and accents", () => {
		expect(parseThemeQuery({ preset: "neon" }).preset).toBe("obsidian")
		expect(parseThemeQuery({ accent: "gold" }).accent).toBe("sapphire")
	})
	it("accepts all four presets", () => {
		for (const preset of ["obsidian", "paper", "sapphire", "glacier"]) {
			expect(parseThemeQuery({ preset }).preset).toBe(preset)
		}
	})
})

describe("buildThemeItem", () => {
	it("emits a registry:theme item with dashless theme keys only", () => {
		const item = buildThemeItem({ preset: "obsidian", accent: "vermilion", radius: 0.5 })
		expect(item.type).toBe("registry:theme")
		expect(item.name).toBe("origami-theme")
		const theme = (item.cssVars as Record<string, Record<string, string>>).theme
		for (const key of Object.keys(theme)) {
			expect(key.startsWith("--")).toBe(false)
		}
		expect(theme.radius).toBe("0.5rem")
		expect(theme["origami-accent"]).toBe("#E84D24")
	})

	it("dark presets keep obsidian surfaces in dark vars", () => {
		const item = buildThemeItem({ preset: "obsidian", accent: "sapphire", radius: 0.625 })
		const dark = (item.cssVars as Record<string, Record<string, Record<string, string>>>).dark
		expect(dark.background).toBe("#06070A")
		expect(dark.card).toBe("#0B0D13")
		expect(dark["muted-foreground"]).toBe("#8E95A5")
	})

	it("paper preset uses archival paper OKLCH in light vars", () => {
		const item = buildThemeItem({ preset: "paper", accent: "platinum", radius: 0.625 })
		const light = (item.cssVars as Record<string, Record<string, Record<string, string>>>).light
		expect(light.background).toContain("oklch(")
	})
})

describe("presetPreviewVars", () => {
	it("exposes background/foreground/card/border deltas", () => {
		const vars = presetPreviewVars("sapphire")
		expect(vars["--background"]).toBe("#070A12")
		expect(vars["--card"]).toBe("#0B101B")
	})
})
