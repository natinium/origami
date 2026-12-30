#!/usr/bin/env node
/**
 * License hygiene gate.
 * - with args: checks the given registry source files (lint-staged mode)
 * - without args: scans registry/{shared,primitives,pages,demos,contracts}
 * Free items: MIT header required, ZERO gsap/lenis imports, zero Commons-Clause markers.
 */
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { checkLicense } from "../registry-tools/src/licenses.ts"

const ROOT = process.cwd()

function collect(dir: string, acc: string[] = []): string[] {
        let entries: string[]
        try {
                entries = readdirSync(join(ROOT, dir))
        } catch {
                return acc
        }
        for (const e of entries) {
                const rel = join(dir, e)
                const st = statSync(join(ROOT, rel))
                if (st.isDirectory()) collect(rel, acc)
                else if (/\.(tsx?|mts?)$/.test(e)) acc.push(rel)
        }
        return acc
}

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"))
const files =
        args.length > 0
                ? args
                : ["registry/shared", "registry/primitives", "registry/pages", "registry/demos", "registry/contracts"].flatMap(
                                (d) => collect(d),
                        )

let failures = 0
for (const rel of files) {
        // lint-staged passes absolute paths; repo-relative scans come from argv
        const abs = rel.startsWith("/") ? rel : join(ROOT, rel)
        const tier = rel.includes("registry/pro/") ? "pro" : "free"
        const issues = checkLicense(rel, readFileSync(abs, "utf8"), tier)
        for (const i of issues) {
                console.error(`✗ ${i.file}: ${i.issue}`)
                failures++
        }
}

if (failures > 0) {
        console.error(`\nlicense:check FAILED with ${failures} issue(s)`)
        process.exit(1)
}
console.log(`license:check PASS (${files.length} files)`)
