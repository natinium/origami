/**
 * Consumer-ready source resolution for free registry items.
 *
 * Pro landing pages compose free components via relative imports
 * ("./fold-tabs"). At CONSUMER time those siblings must be self-contained
 * files: Class 2 primitives import their contract relatively, which resolves
 * inside the monorepo but not beside an installed page. This module produces
 * the consumer form: for Class 2 items the contract body is inlined into the
 * component source (same transform the registry builder applies to shipped
 * JSON), for everything else the shared source is verbatim.
 */
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

export function readConsumerSource(root: string, name: string): string | null {
	// Class 1 shared components (+ shared pages) live verbatim in registry/shared
	const shared = join(root, "registry/shared", `${name}.tsx`)
	if (existsSync(shared)) return readFileSync(shared, "utf8")
	const page = join(root, "registry/pages", `${name}.tsx`)
	if (existsSync(page)) return readFileSync(page, "utf8")

	// Class 2 dual-variant primitives — inline the contract so the file is
	// self-contained on a consumer machine
	const base = join(root, "registry/primitives/base", `${name}.tsx`)
	const contract = join(root, "registry/contracts", `${name}-contract.ts`)
	if (existsSync(base)) {
		const src = readFileSync(base, "utf8")
		if (!existsSync(contract)) return src
		const body = readFileSync(contract, "utf8")
			.replace(/^\/\*\*[\s\S]*?\*\/\s*/, "")
			.trim()
		const withContract = src.replace(new RegExp(`import type \\{[^}]*\\} from ["'][^"']*${name}-contract["'];?`), body)
		// the primitive re-exported the contract types — now declared locally,
		// the bare re-export line would collide (TS2484)
		const contractNames = [...body.matchAll(/export interface (\w+)/g)].map((mm) => mm[1])
		return withContract.replace(/export type \{[^}]*\};?\n/, (line) => {
			const names = [...line.matchAll(/\w+/g)].map((mm) => mm[0]).filter((w) => w !== "export" && w !== "type")
			return names.every((n) => contractNames.includes(n)) ? "" : line
		})
	}
	return null
}
