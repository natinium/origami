import { describe, expect, it } from "vitest"
import { assertManifest, type Manifest, validateManifest } from "../src/manifests"

const base: Manifest = {
	name: "fold-card",
	tier: "free",
	class: 1,
	variant: null,
	type: "registry:block",
	title: "Fold Card",
	description: "Test item",
	category: "motion",
	dependencies: ["motion@15.0.3"],
	files: [{ path: "registry/shared/fold-card.tsx", type: "registry:block", target: "" }],
}

describe("manifest validation", () => {
	it("accepts a clean class 1 manifest", () => {
		expect(validateManifest(base)).toEqual([])
		expect(() => assertManifest(base)).not.toThrow()
	})

	it("rejects dashed cssVars.theme keys (spike 5 quad-dash bug)", () => {
		const bad = { ...base, cssVars: { theme: { "--fold-surface": "oklch(0.9 0 0)" } } }
		expect(validateManifest(bad).join()).toMatch(/dashless/)
	})

	it("rejects string css (spike 5 zod error)", () => {
		const bad = { ...base, css: ".fold-card { opacity: 1 }" as unknown as Manifest["css"] }
		expect(validateManifest(bad).join()).toMatch(/record/)
	})

	it("rejects nested @theme in css (spike 1 crash, magicui#959)", () => {
		const bad = { ...base, css: { "@theme": { "--x": "1" } } }
		expect(validateManifest(bad).join()).toMatch(/@theme/)
	})

	it("rejects unreferenced keyframes (spike 1: tailwind drops them)", () => {
		const bad = { ...base, css: { "@keyframes spin-a-bit": { to: { transform: "rotate(1turn)" } } } }
		expect(validateManifest(bad).join()).toMatch(/no referencing declaration/)
	})

	it("accepts referenced keyframes", () => {
		const ok = {
			...base,
			cssVars: { theme: { "animate-spin-a-bit": "spin-a-bit 1s linear infinite" } },
			css: { "@keyframes spin-a-bit": { to: { transform: "rotate(1turn)" } } },
		}
		expect(validateManifest(ok)).toEqual([])
	})

	it("requires explicit target on files (spike 1 G2)", () => {
		const bad = {
			...base,
			files: [{ path: "registry/shared/fold-card.tsx", type: "registry:block" }] as Manifest["files"],
		}
		expect(validateManifest(bad).join()).toMatch(/target/)
	})

	it("requires namespaced registryDependencies (spike 5 KEY FINDING)", () => {
		const bad = { ...base, registryDependencies: ["fold-card"] }
		expect(validateManifest(bad).join()).toMatch(/namespaced/)
		const ok = { ...base, registryDependencies: ["@origami/shader-stage", "https://example.com/x.json"] }
		expect(validateManifest(ok)).toEqual([])
	})

	it("class 2 requires variant; class 1 forbids it", () => {
		const c2 = { ...base, class: 2 as const, variant: null }
		expect(validateManifest(c2).join()).toMatch(/variant/)
		const c1bad = { ...base, variant: "radix" as const }
		expect(validateManifest(c1bad).join()).toMatch(/style-agnostic/)
	})
})
