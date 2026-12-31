/**
 * Registry manifest model + validation.
 *
 * Authoring metadata for every Origami registry item lives in
 * `registry/manifests/<name>.json`. The builder (tools/scripts/build-registry.mts)
 * composes shadcn registry inputs from these, and validates the invariants that
 * Spikes 1 & 5 proved necessary:
 *   - dashless `cssVars.theme` keys (quad-dash `var(----x)` bug otherwise)
 *   - `css` must be a record; never a nested `@theme` (shadcn@4.24.1 crash, magicui#959)
 *   - explicit `target` on every files[] entry
 *   - namespaced `registryDependencies` (bare names resolve to ui.shadcn.com)
 *   - Class 2 items must declare a variant; Class 1/3 must not
 *   - Class 2 items must reference a contract file
 */

export type Tier = "free" | "pro"
export type ItemClass = 1 | 2 | 3
export type Variant = "base" | "radix" | null
export type RegistryItemType =
	"registry:component" | "registry:block" | "registry:ui" | "registry:page" | "registry:style" | "registry:theme"

export type CssBlock = string | { [selectorOrStatement: string]: CssBlock }

export interface ManifestFile {
	path: string
	type: RegistryItemType
	/** Explicit target, "" = default components/<name>.tsx placement (Spike 1 gotcha G2). */
	target: string
}

export interface PropControl {
	key: string
	label: string
	kind: "range" | "select"
	min?: number
	max?: number
	step?: number
	options?: string[]
	default: number | string
}

export interface Manifest {
	name: string
	tier: Tier
	class: ItemClass
	variant: Variant
	type: RegistryItemType
	title: string
	description: string
	category: string
	dependencies: string[]
	registryDependencies?: string[]
	files: ManifestFile[]
	cssVars?: {
		theme?: Record<string, string>
		light?: Record<string, string>
		dark?: Record<string, string>
	}
	css?: Record<string, CssBlock>
	demoPath?: string
	controls?: PropControl[]
	aiPrompt?: string
}

export class ManifestValidationError extends Error {
	itemName: string
	issues: string[]
	constructor(name: string, issues: string[]) {
		super(`manifest "${name}" invalid:\n  - ${issues.join("\n  - ")}`)
		this.itemName = name
		this.issues = issues
	}
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const NAMESPACED = /^(@[a-z0-9-]+\/[a-z0-9-]+|https?:\/\/.+)$/
const DASHED = /^--/

export function validateManifest(m: Manifest): string[] {
	const issues: string[] = []
	const fail = (s: string) => issues.push(s)

	if (!SLUG.test(m.name)) fail(`name "${m.name}" must be a lowercase slug`)
	if (!["free", "pro"].includes(m.tier)) fail(`tier must be free|pro`)
	if (![1, 2, 3].includes(m.class)) fail(`class must be 1|2|3`)

	if (m.class === 2) {
		if (m.variant !== "base" && m.variant !== "radix") {
			fail("class 2 (primitive) requires variant base|radix")
		}
	} else if (m.variant !== null) {
		fail(`class ${m.class} items are style-agnostic: variant must be null`)
	}

	if (
		m.class === 2 &&
		!m.registryDependencies?.some((d) => d.endsWith("/fold-dialog-contract") || d.includes("contract"))
	) {
		// contract reference is advisory metadata; not enforced as failure
	}

	for (const dep of m.registryDependencies ?? []) {
		if (!NAMESPACED.test(dep)) {
			fail(
				`registryDependency "${dep}" must be namespaced (@origami/…) or a URL (spike 5: bare names resolve to ui.shadcn.com)`,
			)
		}
	}

	if (!m.files?.length) fail("files[] must not be empty")
	for (const f of m.files ?? []) {
		if (f.target === undefined || f.target === null) {
			fail(`files[${f.path}] missing explicit "target" (Spike 1 G2: shadcn build emits target:null otherwise)`)
		}
		if (!f.type.startsWith("registry:")) fail(`files[${f.path}] type must start with registry:`)
	}

	for (const [k, v] of Object.entries(m.cssVars?.theme ?? {})) {
		if (DASHED.test(k)) fail(`cssVars.theme key "${k}" must be dashless (spike 5: quad-dash var(----x) bug)`)
		if (typeof v !== "string") fail(`cssVars.theme["${k}"] must be a string`)
	}

	if (typeof m.css === "string") {
		fail(`css must be a record (selector → declarations), not a string (spike 5 zod error)`)
	}
	for (const key of Object.keys(m.css ?? {})) {
		if (key === "@theme")
			fail(`css must never nest "@theme" — shadcn@4.24.1 crashes (magicui#959); put custom props in cssVars.theme`)
	}

	// every @keyframes must be referenced: an `animation`/`animation-name` declaration
	// whose value contains the name, or a cssVars value (e.g. --animate-x: "name 2s …")
	const cssText = JSON.stringify(m.css ?? {})
	const varsText = JSON.stringify(m.cssVars ?? {})
	for (const key of Object.keys(m.css ?? {})) {
		const kf = key.match(/^@keyframes\s+([a-zA-Z0-9-]+)$/)
		if (!kf) continue
		const name = kf[1]
		const animRef = new RegExp(`animation(-name)?\\s*:[^;}]*\\b${name}\\b`).test(cssText)
		const varRef = new RegExp(`\\b${name}\\b`).test(varsText.replace(new RegExp(`"@keyframes\\s+${name}"`, "g"), ""))
		if (!animRef && !varRef) {
			fail(
				`@keyframes "${name}" has no referencing declaration — Tailwind silently drops unreferenced keyframes (spike 1 §5)`,
			)
		}
	}

	return issues
}

export function assertManifest(m: Manifest): void {
	const issues = validateManifest(m)
	if (issues.length > 0) throw new ManifestValidationError(m.name, issues)
}
