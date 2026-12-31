import { describe, expect, it } from "vitest"
import { proRegistryUrls, resolveStyle } from "../src/styles"

describe("resolveStyle (worker /r/pro/styles mapping, PRD §4.2.4)", () => {
	it("maps radix styles → radix", () => {
		expect(resolveStyle("radix")).toBe("radix")
		expect(resolveStyle("radix-nova")).toBe("radix")
	})
	it("maps new-york and default → radix", () => {
		expect(resolveStyle("new-york")).toBe("radix")
		expect(resolveStyle("new-york-v4")).toBe("radix")
		expect(resolveStyle("default")).toBe("radix")
	})
	it("maps origami-base and unknown → base", () => {
		expect(resolveStyle("origami-base")).toBe("base")
		expect(resolveStyle("base")).toBe("base")
		expect(resolveStyle("weird-style")).toBe("base")
	})
	it("is case-insensitive", () => {
		expect(resolveStyle("New-York")).toBe("radix")
	})
})

describe("proRegistryUrls canonical forms", () => {
	it("emits flat + base + radix + styles forms", () => {
		const urls = proRegistryUrls("https://origami.paragon.et", "refraction-hero")
		expect(urls).toContain("https://origami.paragon.et/r/pro/refraction-hero.json")
		expect(urls).toContain("https://origami.paragon.et/r/pro/base/refraction-hero.json")
		expect(urls).toContain("https://origami.paragon.et/r/pro/radix/refraction-hero.json")
		expect(urls).toContain("https://origami.paragon.et/r/pro/styles/new-york/refraction-hero.json")
		expect(urls).toHaveLength(6)
	})
})
