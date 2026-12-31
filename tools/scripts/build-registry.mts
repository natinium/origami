#!/usr/bin/env node
/**
 * Orgami registry builder — production version of the Spike 5 pipeline.
 *
 * Reads registry/manifests/*.json, composes four shadcn registry inputs
 * (free-base / free-radix / pro-base / pro-radix — per-style-variant builds are
 * REQUIRED: a single merged pro registry would collide same-name base+radix
 * items in shadcn's flat output), runs `shadcn build`, then post-processes:
 *
 *   apps/web/public/r/free/{name}.json          ← FREE (static assets, MIT)
 *   apps/web/public/r/free/radix/{name}.json    ← FREE radix variant
 *   apps/web/public/r/free/registry.json        ← flat free index
 *   dist/r-pro/{base,radix}/{name}.json         ← ALL items (Bearer-gated KV/bundle)
 *   dist/r-pro/{name}.json                      ← flat alias (= base)
 *   dist/r-pro/registry.json                    ← flat all-items index
 *   dist/r-pro/pro-only/{base,radix}.json       ← Worker bundle imports
 *   apps/web/src/components/<name>.tsx          ← source sync for @/components imports
 *   apps/web/src/components/demos/*.demo.tsx    ← demo sync
 *   apps/web/src/components/_radix-variants/*   ← radix copies (contract check only)
 *   apps/web/src/generated/registry-manifest.json
 *   apps/web/src/generated/component-props.json
 *   apps/web/src/generated/contract-check.ts    ← dual-variant tsc gate
 *   apps/web/public/llms.txt, llms-full.txt
 *
 * Leak safety: Pro SOURCE lives in registry/pro/ (gitignored). If a Pro source
 * is missing (e.g. CI on the public repo), the item is skipped from pro builds
 * with a warning; docs still show its metadata. Pro names must never appear
 * under apps/web/public/ — the leak check below fails the build if they do.
 */
import { execSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { basename, join } from "node:path"
import ts from "typescript"
import { readConsumerSource } from "../registry-tools/src/consumer-source.ts"
import { checkLicense } from "../registry-tools/src/licenses.ts"
import { assertManifest, type Manifest } from "../registry-tools/src/manifests.ts"

const ROOT = process.cwd()
if (basename(ROOT) !== "orgami" && !existsSync(join(ROOT, "pnpm-workspace.yaml"))) {
        console.error("build-registry.mts must run from the monorepo root")
        process.exit(1)
}
const SHADCN = process.env.ORGAMI_SHADCN_VERSION ?? "4.24.1"
const log: string[] = []
const note = (m: string) => {
        console.log(m)
        log.push(m)
}

// ---------- a. load + validate manifests ----------
const manifestDir = join(ROOT, "registry/manifests")
const manifests: Manifest[] = readdirSync(manifestDir)
        .filter((f) => f.endsWith(".json"))
        .map((f) => JSON.parse(readFileSync(join(manifestDir, f), "utf8")) as Manifest)
for (const m of manifests) assertManifest(m)
note(`== manifests: ${manifests.length} valid ==`)

// license gate on all present sources
for (const m of manifests) {
        for (const f of m.files) {
                const p = join(ROOT, f.path)
                if (!existsSync(p)) continue
                for (const issue of checkLicense(f.path, readFileSync(p, "utf8"), m.tier)) {
                        console.error(`LICENSE GATE: ${issue.file}: ${issue.issue}`)
                        process.exit(1)
                }
        }
}
note("== license gate: pass ==")

const free = manifests.filter((m) => m.tier === "free")
const pro = manifests.filter((m) => m.tier === "pro")

// ---------- b. resolve sources ----------
const sourceFor = (m: Manifest): string | null => {
        const p = join(ROOT, m.files[0].path)
        return existsSync(p) ? p : null
}

const missingPro: string[] = []
for (const m of pro) {
        if (!sourceFor(m)) missingPro.push(m.name)
}
if (missingPro.length > 0) {
        note(
                `!! pro sources missing (private repo absent in this checkout): ${missingPro.join(", ")} — building metadata-only`,
        )
}

const buildable = (m: Manifest): boolean => m.tier === "free" || Boolean(sourceFor(m))

const itemsOf = (list: Manifest[], variant: "base" | "radix") =>
        list
                .filter(buildable)
                .filter((m) => (m.class === 2 ? m.variant === variant : true))
                .map((m) => {
                        const { tier: _t, class: _c, variant: _v, category: _c2, demoPath: _d, controls: _c3, aiPrompt: _a, ...item } = m
                        return item
                })

const freeBase = itemsOf(free, "base")
const freeRadix = itemsOf(free, "radix")
const proBase = itemsOf([...free, ...pro], "base")
const proRadix = itemsOf([...free, ...pro], "radix")

const META = {
        $schema: "https://ui.shadcn.com/schema/registry.json",
        name: "orgami",
        homepage: "https://orgami.paragon.et",
}

// ---------- c. compose + shadcn build ----------
mkdirSync(join(ROOT, "build"), { recursive: true })
const runs: Array<[string, Manifest[]]> = [
        ["registry.free-base.json", freeBase],
        ["registry.free-radix.json", freeRadix],
        ["registry.pro-base.json", proBase],
        ["registry.pro-radix.json", proRadix],
]
for (const [file, items] of runs) {
        writeFileSync(join(ROOT, "build", file), JSON.stringify({ ...META, items }, null, 2))
}
note(
        `== composed 4 registry inputs (free-base ${freeBase.length}, free-radix ${freeRadix.length}, pro-base ${proBase.length}, pro-radix ${proRadix.length} items) ==`,
)

const outDirs: Array<[string, string]> = [
        ["build/registry.free-base.json", "build/out-free-base"],
        ["build/registry.free-radix.json", "build/out-free-radix"],
        ["build/registry.pro-base.json", "build/out-pro-base"],
        ["build/registry.pro-radix.json", "build/out-pro-radix"],
]
for (const [inFile, outDir] of outDirs) {
        note(`== shadcn build ${inFile} ==`)
        try {
                const out = execSync(`pnpm dlx shadcn@${SHADCN} build ${inFile} -o ${outDir}`, {
                        cwd: ROOT,
                        encoding: "utf8",
                        stdio: ["ignore", "pipe", "pipe"],
                })
                note(out.trim())
        } catch (e: unknown) {
                const err = e as { stdout?: string; stderr?: string }
                console.error(`shadcn build FAILED for ${inFile}`)
                console.error(err.stdout ?? "")
                console.error(err.stderr ?? "")
                writeFileSync(join(ROOT, "build/build-error.log"), log.join("\n"))
                process.exit(1)
        }
}

// ---------- d. post-process ----------
rmSync(join(ROOT, "apps/web/public/r"), { recursive: true, force: true })
rmSync(join(ROOT, "dist/r-pro"), { recursive: true, force: true })

const readBuilt = (dir: string, name: string): string | null => {
        const p = join(ROOT, dir, `${name}.json`)
        return existsSync(p) ? readFileSync(p, "utf8") : null
}

/**
 * Class 2 consumer self-containment: the registry source imports its contract
 * relatively ("../../contracts/<name>-contract") which resolves inside the
 * monorepo but NOT on a consumer machine. shadcn build keeps the import verbatim
 * (and shadcn install treats extra files[] entries as registry deps), so we
 * inline the contract body into the component file at distribution time.
 */
const inlineContract = (name: string, builtJson: string): string => {
        try {
                const item = JSON.parse(builtJson) as { files?: Array<{ path: string; content: string }> }
                const contractSrc = join(ROOT, `registry/contracts/${name}-contract.ts`)
                if (!item.files?.length || !existsSync(contractSrc)) return builtJson
                const contract = readFileSync(contractSrc, "utf8")
                // strip the license header (already on the component) — keep imports + interfaces
                const body = contract.replace(/^\/\*\*[\s\S]*?\*\/\s*/, "").trim()
                let content = item.files[0].content.replace(
                        new RegExp(`import type \\{[^}]*\\} from ["'][^"']*${name}-contract["'];?`),
                        body,
                )
                // the component re-exported the contract types — now declared locally, so
                // the bare re-export line would collide (TS2484)
                const contractNames = [...body.matchAll(/export interface (\w+)/g)].map((mm) => mm[1])
                if (contractNames.length > 0) {
                        content = content.replace(/export type \{[^}]*\};?\n/, (line) => {
                                const names = [...line.matchAll(/\w+/g)].map((mm) => mm[0]).filter((w) => w !== "export" && w !== "type")
                                return names.every((n) => contractNames.includes(n)) ? "" : line
                        })
                }
                item.files[0].content = content
                return JSON.stringify(item, null, "\t")
        } catch {
                return builtJson
        }
}

const readBuiltItem = (dir: string, name: string, m: Manifest): string | null => {
        const raw = readBuilt(dir, name)
        if (raw === null) return null
        return m.class === 2 ? inlineContract(name, raw) : raw
}

const writeOut = (path: string, content: string) => {
        mkdirSync(join(ROOT, path, ".."), { recursive: true })
        writeFileSync(join(ROOT, path), content)
}

const _proNames = pro.map((m) => m.name)

// FREE static registry
for (const m of free) {
        const baseJson = readBuiltItem("build/out-free-base", m.name, m)
        const radixJson = m.class === 2 ? readBuiltItem("build/out-free-radix", m.name, m) : baseJson
        if (!baseJson || !radixJson) {
                console.error(`missing built output for free item ${m.name}`)
                process.exit(1)
        }
        writeOut(`apps/web/public/r/free/${m.name}.json`, baseJson)
        writeOut(`apps/web/public/r/free/radix/${m.name}.json`, radixJson)
}
const freeIndex = free.map((m) => ({
        name: m.name,
        title: m.title,
        type: m.type,
        tier: m.tier,
        class: m.class,
        category: m.category,
        description: m.description,
}))
writeOut("apps/web/public/r/free/registry.json", JSON.stringify({ ...META, items: freeIndex }, null, 2))
note("== FREE registry written to apps/web/public/r/free ==")

// PRO distribution (base + radix + flat alias)
let proBuiltCount = 0
for (const m of pro) {
        const baseJson = readBuiltItem("build/out-pro-base", m.name, m)
        const radixJson = readBuiltItem("build/out-pro-radix", m.name, m)
        if (!baseJson || !radixJson) {
                note(`!! skipping pro distribution for ${m.name} (source absent)`)
                continue
        }
        writeOut(`dist/r-pro/base/${m.name}.json`, baseJson)
        writeOut(`dist/r-pro/radix/${m.name}.json`, radixJson)
        writeOut(`dist/r-pro/${m.name}.json`, baseJson)
        proBuiltCount++
}
const allIndex = manifests.map((m) => ({
        name: m.name,
        title: m.title,
        type: m.type,
        tier: m.tier,
        class: m.class,
        category: m.category,
        description: m.description,
}))
writeOut("dist/r-pro/registry.json", JSON.stringify({ ...META, items: allIndex }, null, 2))

// Worker bundle imports (pro items only, keyed by name)
const proOnlyBase: Record<string, unknown> = {}
const proOnlyRadix: Record<string, unknown> = {}
for (const m of pro) {
        const b = readBuilt("build/out-pro-base", m.name)
        const r = readBuilt("build/out-pro-radix", m.name)
        if (b) proOnlyBase[m.name] = JSON.parse(b)
        if (r) proOnlyRadix[m.name] = JSON.parse(r)
}
writeOut("dist/r-pro/pro-only/base.json", JSON.stringify({ items: proOnlyBase }, null, 2))
writeOut("dist/r-pro/pro-only/radix.json", JSON.stringify({ items: proOnlyRadix }, null, 2))
note(`== PRO distribution written (built items: ${proBuiltCount}/${pro.length}) ==`)

// ---------- e. web-app source sync ----------
rmSync(join(ROOT, "apps/web/src/components/_radix-variants"), { recursive: true, force: true })
const syncTargets: string[] = []
for (const m of free) {
        for (const f of m.files) {
                const src = join(ROOT, f.path)
                if (!existsSync(src)) continue
                const dstDir =
                        m.class === 2 && m.variant === "radix" ? "apps/web/src/components/_radix-variants" : "apps/web/src/components"
                const dst = join(ROOT, dstDir, basename(f.path))
                mkdirSync(join(ROOT, dstDir), { recursive: true })
                // class 2 sources import the contract relatively (registry tree); in the app
                // tree the contract copy lives at src/generated/contracts/ — rewrite the import
                let content = readFileSync(src, "utf8")
                if (m.class === 2) {
                        const contractRel = m.variant === "radix" ? "../../generated/contracts/" : "../generated/contracts/"
                        content = content.replace(/(["'])\.\.\/\.\.\/contracts\//g, `$1${contractRel}`)
                }
                writeFileSync(dst, content)
                syncTargets.push(`${dstDir}/${basename(f.path)}`)
        }
        if (m.demoPath && existsSync(join(ROOT, m.demoPath))) {
                const dst = join(ROOT, "apps/web/src/components/demos", `${m.name}.demo.tsx`)
                mkdirSync(join(ROOT, "apps/web/src/components/demos"), { recursive: true })
                cpSync(join(ROOT, m.demoPath), dst)
                syncTargets.push(`demos/${m.name}.demo.tsx`)
        }
}
note(`== synced ${syncTargets.length} sources into apps/web =="`)

// ---------- f. generated: manifest, props, contract check, llms ----------
mkdirSync(join(ROOT, "apps/web/src/generated"), { recursive: true })

const docsManifest = manifests.map((m) => ({
        name: m.name,
        slug: m.name,
        title: m.title,
        description: m.description,
        tier: m.tier,
        class: m.class,
        category: m.category,
        dependencies: m.dependencies,
        registryDependencies: m.registryDependencies ?? [],
        controls: m.controls ?? [],
        aiPrompt: m.tier === "free" ? (m.aiPrompt ?? "") : "", // pro prompts are gated (UnlockModal), never public metadata
        hasDemo: Boolean(m.demoPath) && existsSync(join(ROOT, m.demoPath ?? "")),
        sourceAvailable: m.tier === "free" || Boolean(sourceFor(m)),
}))
writeFileSync(
        join(ROOT, "apps/web/src/generated/registry-manifest.json"),
        JSON.stringify({ generatedAt: new Date().toISOString(), items: docsManifest }, null, 2),
)

// component-props.json — TS compiler API extraction of exported *Props interfaces
interface PropInfo {
        name: string
        type: string
        optional: boolean
        doc: string
}
const propsByItem: Record<string, PropInfo[]> = {}
for (const m of free) {
        const src = sourceFor(m)
        if (!src) continue
        const sf = ts.createSourceFile(src, readFileSync(src, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
        const props: PropInfo[] = []
        const visit = (node: ts.Node): void => {
                if (ts.isInterfaceDeclaration(node) && node.name.text.endsWith("Props")) {
                        for (const member of node.members) {
                                if (!ts.isPropertySignature(member) || !member.type) continue
                                const name = member.name.getText(sf)
                                if (name.startsWith('"') || name.startsWith("data-")) continue
                                props.push({
                                        name,
                                        type: member.type.getText(sf).replace(/\s+/g, " "),
                                        optional: Boolean(member.questionToken),
                                        doc: (ts.getJSDocCommentsAndTags(member)[0]?.getText(sf) ?? "")
                                                .replace(/\*\/$/, "")
                                                .replace(/^\s*\/\*\*?/, "")
                                                .trim(),
                                })
                        }
                }
                ts.forEachChild(node, visit)
        }
        visit(sf)
        propsByItem[m.name] = props
}
writeFileSync(join(ROOT, "apps/web/src/generated/component-props.json"), JSON.stringify(propsByItem, null, 2))

// contract check — dual-variant tsc gate (Spike 5 mechanism)
// The contract file is copied verbatim into src/generated/contracts/ so BOTH
// typecheck contexts (registry/tsconfig.contract.json with path mappings, and
// apps/web) can resolve react for it.
const class2Names = [...new Set(free.filter((m) => m.class === 2).map((m) => m.name))]
mkdirSync(join(ROOT, "apps/web/src/generated/contracts"), { recursive: true })
for (const name of class2Names) {
        const contractSrc = join(ROOT, `registry/contracts/${name}-contract.ts`)
        if (existsSync(contractSrc)) {
                cpSync(contractSrc, join(ROOT, `apps/web/src/generated/contracts/${name}-contract.ts`))
        }
}
const contractLines: string[] = [
        "// AUTO-GENERATED by build-registry.mts — dual-variant contract gate (do not edit).",
        'import type * as React from "react";',
]
for (const name of class2Names) {
        const contractPath = `./contracts/${name}-contract`
        contractLines.push(
                `import type { ${pascal(name)}Props } from "${contractPath}";`,
                `import { ${pascal(name)} as ${pascal(name)}Base } from "@/components/${name}";`,
                `import { ${pascal(name)} as ${pascal(name)}Radix } from "@/components/_radix-variants/${name}";`,
                `const ${name.replace(/-/g, "_")}_base: (p: ${pascal(name)}Props) => React.ReactNode = ${pascal(name)}Base;`,
                `const ${name.replace(/-/g, "_")}_radix: (p: ${pascal(name)}Props) => React.ReactNode = ${pascal(name)}Radix;`,
                `export { ${name.replace(/-/g, "_")}_base, ${name.replace(/-/g, "_")}_radix };`,
        )
}
writeFileSync(join(ROOT, "apps/web/src/generated/contract-check.ts"), `${contractLines.join("\n")}\n`)
note(`== contract check emitted for ${class2Names.length} Class 2 item(s) ==`)

// llms.txt + llms-full.txt
const siteUrl = "https://orgami.paragon.et"
const llms = [
        "# Orgami",
        "",
        "> Studio-grade React/Next.js motion components, WebGL shaders and accessible UI primitives, native to shadcn/ui. Free tier MIT; Pro $149 lifetime (Bearer-gated registry).",
        "",
        "## Install (free)",
        ...free.map((m) => `- \`npx shadcn@latest add @orgami/${m.name}\` — ${m.title}`),
        "",
        "## Docs",
        ...free.map((m) => `- [${m.title}](${siteUrl}/docs/${m.name}): ${m.description}`),
        "",
].join("\n")
writeFileSync(join(ROOT, "apps/web/public/llms.txt"), llms)
const llmsFull = [
        "# Orgami — full catalog",
        "",
        ...manifests.map((m) =>
                [
                        `## ${m.title} (${m.tier === "free" ? "free" : "pro"}, class ${m.class}${m.class === 2 ? `, ${m.variant}` : ""})`,
                        "",
                        m.description,
                        "",
                        m.tier === "free"
                                ? `Install: \`npx shadcn@latest add @orgami/${m.name}\` (radix variant: \`…/r/free/radix/${m.name}.json\`)`
                                : `Install (requires license): \`shadcn add @orgami-pro/${m.name}\` with Authorization: Bearer <ORGAMI-…>`,
                        m.dependencies.length ? `Dependencies: ${m.dependencies.join(", ")}` : "",
                        m.registryDependencies?.length ? `Registry dependencies: ${m.registryDependencies.join(", ")}` : "",
                        m.tier === "free" && m.aiPrompt ? `AI prompt: ${m.aiPrompt}` : "",
                        `Docs: ${siteUrl}/docs/${m.name}`,
                        "",
                ]
                        .filter(Boolean)
                        .join("\n"),
        ),
].join("\n")
writeFileSync(join(ROOT, "apps/web/public/llms-full.txt"), llmsFull)

// ---------- f3. pro page preview sync (gitignored pro-preview tree) ----------
// The isolated /preview/<slug> route renders the compiled demo. Pro PAGE
// sources live in registry/pro/ (gitignored) and are synced into
// apps/web/src/pro-preview/ (ALSO gitignored — the public repo never sees
// them). Public-repo CI (no private sources) emits an empty map file so the
// committed demo-loader import always resolves.
const proPreviewDir = join(ROOT, "apps/web/src/pro-preview")
rmSync(proPreviewDir, { recursive: true, force: true })
mkdirSync(join(proPreviewDir, "demos"), { recursive: true })

// free shared sources are the relative siblings pro pages import ("./paper-aurora")
const sharedDir = join(ROOT, "registry/shared")
for (const f of existsSync(sharedDir) ? readdirSync(sharedDir).filter((x) => x.endsWith(".tsx")) : []) {
        cpSync(join(sharedDir, f), join(proPreviewDir, f))
}

const proPageDemos: string[] = []
for (const m of pro) {
        if (!m.demoPath || !sourceFor(m)) continue
        const pageSrc = join(ROOT, m.files[0].path)
        const demoSrc = join(ROOT, m.demoPath)
        if (!existsSync(pageSrc) || !existsSync(demoSrc)) continue
        // free registryDependencies are ALSO siblings of the page at consumer install
        // time — copy them into pro-preview so the relative imports resolve.
        // readConsumerSource inlines Class 2 contracts (primitives) so the copy
        // compiles standalone in the flat preview tree.
        for (const dep of m.registryDependencies ?? []) {
                const depName = dep.split("/")[1]
                if (!free.some((f) => f.name === depName)) continue
                const consumer = readConsumerSource(ROOT, depName)
                if (consumer) writeFileSync(join(proPreviewDir, `${depName}.tsx`), consumer)
        }
        writeFileSync(join(proPreviewDir, `${m.name}.tsx`), readFileSync(pageSrc, "utf8"))
        // demo wrapper: rewrite "../pages/<name>" → "./<name>" (flat pro-preview layout)
        const demoContent = readFileSync(demoSrc, "utf8").replace(/(["'])\.\.\/pages\//g, "$1../")
        writeFileSync(join(proPreviewDir, "demos", `${m.name}.demo.tsx`), demoContent)
        proPageDemos.push(m.name)
}
const proPageLines = [
        "// AUTO-GENERATED by build-registry.mts — pro landing page demo map (gitignored).",
        "// Non-empty only in checkouts with private pro sources; CI emits an empty map",
        "// so the committed demo-loader import always resolves.",
        'import type { ComponentType } from "react"',
        ...(proPageDemos.length === 0
                ? []
                : [""].concat(proPageDemos.map((n) => `import ${pascal(n)}PageDemo from "@/pro-preview/demos/${n}.demo"`))),
        "",
        "export type DemoProps = Record<string, number | string | boolean | undefined>",
        "",
        "export const PRO_PAGE_DEMOS: Record<string, ComponentType<DemoProps> | null> = {",
        ...(proPageDemos.length === 0
                ? ["    /* no private pro sources in this checkout — /preview/<slug> renders posters */"]
                : proPageDemos.map((n) => `     "${n}": ${pascal(n)}PageDemo,`)),
        "}",
        "",
]
writeFileSync(join(proPreviewDir, "pro-pages.ts"), proPageLines.join("\n"))
note(`== pro-preview sync: ${proPageDemos.length}/${pro.length} pro page demo(s) wired into /preview/* ==`)

// ---------- f4. AI agent skill file ----------
const skillDir = join(ROOT, "skills/orgami")
mkdirSync(skillDir, { recursive: true })
const skillMd = [
        "---",
        'name: "orgami"',
        'description: "Compose Orgami motion components, WebGL shaders and dual-variant primitives — including Pro landing pages — following the ShaderStage pool, reduced-motion and license rules."',
        "---",
        "",
        "# Orgami Agent Skill",
        "",
        "Orgami is a shadcn-native registry of studio-grade React motion components, WebGL shader wrappers and accessible primitives (Base UI + Radix dual variants). Free tier is MIT; Pro ($149 lifetime) is Bearer-gated.",
        "",
        "## Catalog",
        "",
        "| Item | Tier | Class | Install |",
        "| --- | --- | --- | --- |",
        ...manifests.map((m) => {
                const install =
                        m.tier === "free" ? `npx shadcn@latest add @orgami/${m.name}` : `npx shadcn@latest add @orgami-pro/${m.name}`
                return `| ${m.title} | ${m.tier} | ${m.class} | \`${install}\` |`
        }),
        "",
        "## Motion & shader rules (non-negotiable)",
        "",
        "1. Free tier imports: motion/react (LazyMotion) ONLY — zero GSAP, zero lenis.",
        "2. GSAP appears only in Pro items, always inside useGSAP() with gsap.context revert.",
        "3. Lenis MUST be created with autoRaf:false and driven by gsap.ticker.add (single loop).",
        "4. Every live WebGL shader mounts inside <ShaderStage> (pool: ≤6 desktop / ≤3 mobile).",
        "5. speed={0} freezes a shader frame; prefers-reduced-motion renders posters/statics.",
        "6. Colors read CSS theme tokens (var(--card), var(--orgami-accent)…) — never hardcoded hex for surfaces.",
        "7. Class 2 items exist as base (@base-ui/react) and radix (radix-ui) variants with IDENTICAL exported signatures, gated by registry/contracts/*-contract.ts.",
        "8. Pro landing pages: self-contained blocks, 5–7 sections, zero horizontal overflow at 390/768/1440, light+dark polarity, installable via @orgami-pro/<slug> and standalone templates.",
        "",
        "## Theme engine",
        "",
        "Presets: obsidian (dark default), paper (light), sapphire (dark), glacier (light). Accents: sapphire #818CF8, vermilion #E84D24, platinum. Live command:",
        "",
        `npx shadcn@latest add "https://orgami.paragon.et/r/theme.json?preset=sapphire&accent=vermilion&radius=0.5"`,
        "",
        "## Previewing",
        "",
        "- Free docs: https://orgami.paragon.et/docs/<slug>",
        "- Isolated compiled previews (incl. Pro landing pages): https://orgami.paragon.et/preview/<slug>",
].join("\n")
writeFileSync(join(skillDir, "SKILL.md"), skillMd)
// biome-format generated markdown so  stays green after every rebuild
try {
        execSync("./node_modules/.bin/biome format --write skills/orgami/SKILL.md", { stdio: "ignore" })
} catch {
        /* formatter unavailable — file stays generator-formatted */
}
note("== skills/orgami/SKILL.md written ==")

// ---------- g. leak check ----------
// Pro NAMES are public marketing metadata (docs catalog, llms.txt). What must
// never leak is Pro SOURCE: its license header text and exported symbols.
mkdirSync(join(ROOT, "apps/web/public"), { recursive: true })
const PRO_SIGS = [
        "Orgami Pro — Commercial License",
        "RefractionHero",
        "KineticScrollStory",
        "RefractionCanvas",
        "KansoDevPage",
        "LuminaAiPage",
        "AtelierStudioPage",
        "MeridianFintechPage",
        "PulseLaunchPage",
        "SableCommercePage",
        "OrbitChangelogPage",
        "VeritasTrustPage",
        "TerraTopographyPage",
        "FoundryCliPage",
        "refraction-hero.tsx",
        "kinetic-scroll-story.tsx",
        "kanso-dev.tsx",
        "lumina-ai.tsx",
        "atelier-studio.tsx",
        "meridian-fintech.tsx",
        "pulse-launch.tsx",
        "sable-commerce.tsx",
        "orbit-changelog.tsx",
        "veritas-trust.tsx",
        "terra-topography.tsx",
        "foundry-cli.tsx",
]
let leak = ""
try {
        const pattern = PRO_SIGS.join("|")
        leak = execSync(`grep -rl "${pattern}" apps/web/public/ apps/web/src/ || true`, {
                cwd: ROOT,
                encoding: "utf8",
        })
} catch {
        leak = ""
}
// git-aware zero-leak: gitignored files (pro-preview, generated) can never be
// committed to the public repo — only TRACKED hits are real leaks
const leakHits = leak
        .trim()
        .split("\n")
        .filter(Boolean)
        .filter((f) => {
                try {
                        execSync(`git check-ignore -q "${f}"`, { cwd: ROOT, stdio: "ignore" })
                        return false // ignored → cannot leak into the public repo
                } catch {
                        return true // tracked → real leak
                }
        })
if (leakHits.length > 0) {
        console.error(`LEAK CHECK FAILED — pro source signatures in TRACKED files: ${leakHits.join(", ")}`)
        process.exit(1)
}
note("== leak check: NO-LEAK (no pro signatures in tracked files under apps/web/public|src) ==")

// class 1 byte-identity across free styles
for (const m of free.filter((x) => x.class !== 2)) {
        const a = readBuilt("build/out-free-base", m.name)
        const b = readBuilt("build/out-free-radix", m.name)
        if (a !== b) {
                console.error(`style-identity FAIL: ${m.name} differs between free-base and free-radix`)
                process.exit(1)
        }
}
note("== class 1/3 style-identity: byte-identical across styles ==")

writeFileSync(join(ROOT, "build/build-log.txt"), log.join("\n"))
note(
        `\nBUILD COMPLETE — ${free.length} free items, ${proBuiltCount}/${pro.length} pro items built, leak verdict: NO-LEAK`,
)

function pascal(slug: string): string {
        return slug
                .split("-")
                .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
                .join("")
}
