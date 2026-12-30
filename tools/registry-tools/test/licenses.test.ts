import { describe, expect, it } from "vitest"
import { checkLicense, depName, FREE_HEADER, PRO_HEADER } from "../src/licenses"

describe("checkLicense", () => {
	it("requires the tier header on registry sources", () => {
		const issues = checkLicense("registry/shared/x.tsx", "export {}", "free")
		expect(issues[0].issue).toMatch(/missing free license header/)
	})

	it("accepts a properly headed free file", () => {
		const issues = checkLicense("registry/shared/x.tsx", `${FREE_HEADER}\nexport const x = 1`, "free")
		expect(issues).toEqual([])
	})

	it("bans gsap imports in free items", () => {
		const src = `${FREE_HEADER}\nimport { gsap } from "gsap";\nimport { useGSAP } from "@gsap/react";\nexport {}`
		const issues = checkLicense("registry/shared/x.tsx", src, "free")
		expect(issues.map((i) => i.issue).join(" ")).toMatch(/gsap/)
		expect(issues.map((i) => i.issue).join(" ")).toMatch(/@gsap\/react/)
	})

	it("bans lenis in free items", () => {
		const src = `${FREE_HEADER}\nimport Lenis from "lenis";\nexport {}`
		expect(
			checkLicense("registry/shared/x.tsx", src, "free")
				.map((i) => i.issue)
				.join(),
		).toMatch(/lenis/)
	})

	it("bans Commons-Clause source markers in free items", () => {
		const src = `${FREE_HEADER}\n// adapted from react-bits\nexport {}`
		expect(
			checkLicense("registry/shared/x.tsx", src, "free")
				.map((i) => i.issue)
				.join(),
		).toMatch(/Commons-Clause/)
	})

	it("does not flag subpath imports of allowed packages", () => {
		const src = `${FREE_HEADER}\nimport { Dialog } from "@base-ui/react/dialog";\nimport { MeshGradient } from "@paper-design/shaders-react";\nexport {}`
		expect(checkLicense("registry/shared/x.tsx", src, "free")).toEqual([])
	})

	it("pro tier allows gsap but still requires the pro header", () => {
		const src = `${PRO_HEADER}\nimport { gsap } from "gsap";\nexport {}`
		expect(checkLicense("registry/pro/x.tsx", src, "pro")).toEqual([])
		const bad = `import { gsap } from "gsap";\nexport {}`
		expect(checkLicense("registry/pro/x.tsx", bad, "pro")[0].issue).toMatch(/missing pro license header/)
	})
})

describe("depName", () => {
	it("strips version ranges", () => {
		expect(depName("motion@^15.0.3")).toBe("motion")
		expect(depName("@base-ui/react@^1.10.0")).toBe("@base-ui/react")
		expect(depName("lenis")).toBe("lenis")
	})
})
