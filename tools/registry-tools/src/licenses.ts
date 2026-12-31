/**
 * License hygiene gates.
 *
 * Hard rules (PRD §4.2.2 + AGENTS.md §5):
 *  - Free registry items: MIT only. ZERO GSAP imports. Zero Commons-Clause-derived
 *    code (React Bits, Animate UI, Aceternity). lenis is Pro/marketing-only too.
 *  - Every registry source file carries the license header for its tier.
 *  - Pro sources never enter the public repo (gitignored registry/pro/).
 */

export const FREE_HEADER = `/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */`

export const PRO_HEADER = `/**
 * Origami Pro — Commercial License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Requires an active Origami Pro license ($149 lifetime). Not for redistribution.
 * This source is private — it must never appear in a public repository or build.
 */`

const BANNED_FREE_IMPORTS = ["gsap", "@gsap/react", "lenis"]
const COMMONS_MARKERS = ["Commons Clause", "react-bits", "reactbits", "animate-ui", "aceternity"]

export interface LicenseIssue {
	file: string
	issue: string
}

export function checkLicense(filePath: string, content: string, tier: "free" | "pro"): LicenseIssue[] {
	const issues: LicenseIssue[] = []
	const header = tier === "free" ? FREE_HEADER : PRO_HEADER
	const headerLine = header.split("\n")[1] ?? ""

	if (!content.includes(headerLine.trim())) {
		issues.push({ file: filePath, issue: `missing ${tier} license header` })
	}

	if (tier === "free") {
		const imports = content.match(/from\s+["']([^"']+)["']/g) ?? []
		for (const imp of imports) {
			const pkg = imp.replace(/from\s+["']|["']/g, "")
			const root = pkg.startsWith("@") ? pkg.split("/").slice(0, 2).join("/") : pkg.split("/")[0]
			if (BANNED_FREE_IMPORTS.includes(root)) {
				issues.push({ file: filePath, issue: `free item imports banned package "${root}" (Pro/marketing-only)` })
			}
		}
		for (const marker of COMMONS_MARKERS) {
			if (content.toLowerCase().includes(marker.toLowerCase())) {
				issues.push({ file: filePath, issue: `free item references Commons-Clause source marker "${marker}"` })
			}
		}
	}
	return issues
}

/** Extract package name (no version range) from a dependency spec. */
export function depName(spec: string): string {
	if (spec.startsWith("@")) return spec.split("@").slice(0, 2).join("@")
	return spec.split("@")[0]
}
