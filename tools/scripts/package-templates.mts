#!/usr/bin/env node
/**
 * Orgami Pro — standalone template packager (Phase 3A).
 *
 * $149 lifetime buyers receive BOTH the registry items (@orgami-pro/<slug>)
 * AND complete, ready-to-deploy Next.js starter projects. For every Class 3
 * Pro landing page manifest this script generates:
 *
 *   dist/templates/<slug>/            standalone Next.js 16 + React 19 project
 *   dist/templates/<slug>.zip         Polar file-download artifact
 *
 * Rules:
 *  - dependencies are declared per-template (parsed from the copied sources);
 *    GSAP is NEVER vendored — consumers install it from npm (Standard License)
 *  - Tweakcn-compatible OKLCH CSS variables for light AND dark in globals.css
 *  - src/orgami.config.ts is the central knob set (accent, radius, uniforms)
 *  - mandatory smoke gate: the kanso-dev template must pass `pnpm install`
 *    + `tsc --noEmit` + `next build` completely standalone (run with --smoke)
 */
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { basename, join } from "node:path"
import { readConsumerSource } from "../registry-tools/src/consumer-source.ts"

const ROOT = process.cwd()
if (!existsSync(join(ROOT, "pnpm-workspace.yaml"))) {
        console.error("package-templates.mts must run from the monorepo root")
        process.exit(1)
}

/** canonical versions — single source with the monorepo apps/web deps */
const VERSIONS = {
        next: "16.5.3",
        react: "19.3.1",
        "react-dom": "19.3.1",
        typescript: "5.9.3",
        tailwindcss: "4.3.5",
        "@tailwindcss/postcss": "4.3.5",
        "@base-ui/react": "1.10.0",
        "radix-ui": "1.10.1",
        motion: "15.0.3",
        gsap: "3.15.1",
        "@gsap/react": "2.1.2",
        lenis: "1.3.32",
        "@paper-design/shaders-react": "0.0.84",
        ogl: "1.0.11",
        "lucide-react": "1.97.0",
        "@types/react": "^19",
        "@types/react-dom": "^19",
        "@types/node": "^24",
}

interface TemplateSpec {
        slug: string
        pageFile: string
        demoFile: string
        manifest: {
                name: string
                title: string
                description: string
                dependencies: string[]
                registryDependencies?: string[]
        }
        siblings: string[] // free components copied alongside (relative ./imports)
}

function pascal(slug: string): string {
        return slug
                .split("-")
                .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
                .join("")
}

/** collect transitive free siblings: pro page relative imports → consumer-ready sources */
function collectSiblings(
        pageContent: string,
        manifest: TemplateSpec["manifest"],
        acc = new Set<string>(),
): Set<string> {
        const imports = [...pageContent.matchAll(/from\s+["']\.\/([a-z0-9-]+)["']/g)].map((m) => m[1])
        const declared = (manifest.registryDependencies ?? []).map((d) => d.split("/")[1] ?? d)
        for (const name of new Set([...imports, ...declared])) {
                if (acc.has(name)) continue
                const src = readConsumerSource(ROOT, name)
                if (!src) continue
                acc.add(name)
                collectSiblings(src, { ...manifest, registryDependencies: [] }, acc)
        }
        return acc
}

function buildSpec(manifestPath: string): TemplateSpec | null {
        const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as TemplateSpec["manifest"]
        const raw = JSON.parse(readFileSync(manifestPath, "utf8")) as {
                class?: number
                files: Array<{ path: string }>
                demoPath?: string
        }
        if (raw.class !== 3) return null
        const pageFile = raw.files[0].path
        if (!existsSync(join(ROOT, pageFile))) return null // private sources absent
        return {
                slug: manifest.name,
                pageFile,
                demoFile: raw.demoPath ?? "",
                manifest,
                siblings: [],
        }
}

function npmImportsOf(sources: Array<{ path: string; content: string }>): Set<string> {
        const pkgs = new Set<string>()
        for (const s of sources) {
                for (const m of s.content.matchAll(/from\s+["']([^"'.][^"']*)["']/g)) {
                        const spec = m[1]
                        const pkg = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]
                        if (VERSIONS[pkg]) pkgs.add(pkg)
                }
        }
        return pkgs
}

function writeTemplate(spec: TemplateSpec, outDir: string): Array<{ path: string; content: string }> {
        const compName = `${pascal(spec.slug)}Page`
        const pageContent = readFileSync(join(ROOT, spec.pageFile), "utf8")
        const siblings = [...collectSiblings(pageContent, spec.manifest)]
        const sources = [{ path: spec.pageFile, content: pageContent }]
        for (const name of siblings) {
                const src = readConsumerSource(ROOT, name)
                if (src) sources.push({ path: `registry-shared/${name}.tsx`, content: src })
        }
        const deps = [...npmImportsOf(sources)].sort()
        const gsapUsed = deps.includes("gsap")

        // ---- project files ----
        const rel = (p: string) => join(outDir, p)

        writeFileSync(
                rel("package.json"),
                `${JSON.stringify(
                        {
                                name: `@orgami-pro/template-${spec.slug}`,
                                private: true,
                                version: "0.1.0",
                                packageManager: "pnpm@12.31.0",
                                engines: { node: ">=20" },
                                scripts: {
                                        dev: "next dev",
                                        build: "next build",
                                        start: "next start",
                                        typecheck: "tsc --noEmit",
                                },
                                dependencies: Object.fromEntries([
                                        ...deps.map((d) => [d, VERSIONS[d]]),
                                        ["react", VERSIONS.react],
                                        ["react-dom", VERSIONS["react-dom"]],
                                ]),
                                devDependencies: {
                                        next: VERSIONS.next,
                                        typescript: VERSIONS.typescript,
                                        tailwindcss: VERSIONS.tailwindcss,
                                        "@tailwindcss/postcss": VERSIONS["@tailwindcss/postcss"],
                                        "@types/node": VERSIONS["@types/node"],
                                        "@types/react": VERSIONS["@types/react"],
                                        "@types/react-dom": VERSIONS["@types/react-dom"],
                                },
                        },
                        null,
                        2,
                )}\n`,
        )

        writeFileSync(
                rel("tsconfig.json"),
                `${JSON.stringify(
                        {
                                compilerOptions: {
                                        target: "ES2022",
                                        lib: ["dom", "dom.iterable", "esnext"],
                                        allowJs: true,
                                        skipLibCheck: true,
                                        strict: true,
                                        noEmit: true,
                                        esModuleInterop: true,
                                        module: "esnext",
                                        moduleResolution: "bundler",
                                        resolveJsonModule: true,
                                        isolatedModules: true,
                                        jsx: "preserve",
                                        incremental: true,
                                        plugins: [{ name: "next" }],
                                        paths: { "@/*": ["./src/*"] },
                                },
                                include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
                                exclude: ["node_modules"],
                        },
                        null,
                        2,
                )}\n`,
        )

        writeFileSync(
                rel("postcss.config.mjs"),
                'const config = { plugins: ["@tailwindcss/postcss"] };\nexport default config;\n',
        )

        writeFileSync(
                rel("next.config.ts"),
                'import type { NextConfig } from "next"\n\nconst nextConfig: NextConfig = {}\n\nexport default nextConfig\n',
        )

        // layout — injects orgami.config knobs as CSS variables
        mkdirSync(rel("src/app"), { recursive: true })
        mkdirSync(rel("src/components"), { recursive: true })
        writeTemplateLayout(outDir)
        writeFileSync(
                rel("src/app/page.tsx"),
                `import ${compName} from "@/components/${spec.slug}"

export default function Home() {
        return <${compName} />
}
`,
        )

        // globals.css — Tweakcn-compatible OKLCH tokens, light + dark, obsidian default
        writeFileSync(rel("src/app/globals.css"), TEMPLATE_GLOBALS_CSS)

        // orgami.config.ts — central knobs
        const accent = "#818CF8"
        writeFileSync(
                rel("src/orgami.config.ts"),
                `/**
 * Orgami template config — the single place to retune the theme.
 *
 * These values feed the CSS variables injected in src/app/layout.tsx.
 * Colors are token-agnostic: swap any value and every Orgami component
 * (plus the landing page) follows, including shader poster colors that
 * read --orgami-accent at mount.
 */
export const orgamiConfig = {
        /** signature preset: "obsidian" | "paper" | "sapphire" | "glacier" */
        preset: "obsidian",
        /** accent used for CTAs, specular edges and shader highlights */
        accent: {
                id: "sapphire",
                value: "${accent}",
        },
        /** base radius in rem (0 = architectural square, 1 = soft) */
        radius: 0.75,
        /** default shader uniforms per backdrop component */
        shaders: {
                paperAurora: { speed: 0.7 },
                platinumMesh: { speed: 0.9, scale: 0.8 },
                ribbedGlass: { ribCount: 28, refract: 0.6 },
        },
} as const

export type OrgamiConfig = typeof orgamiConfig
`,
        )

        // components — page + free siblings (consumer-ready: class 2 contracts inlined)
        writeFileSync(rel(`src/components/${spec.slug}.tsx`), pageContent)
        for (const name of siblings) {
                const src = readConsumerSource(ROOT, name)
                if (src) writeFileSync(rel(`src/components/${name}.tsx`), src)
        }

        // README
        writeFileSync(rel("README.md"), TEMPLATE_README(spec, deps, gsapUsed))

        return sources
}

function writeTemplateLayout(outDir: string) {
        const p = join(outDir, "src/app/layout.tsx")
        // assembled from plain string lines — no nested template literals, so no
        // interpolation ever happens while generating
        const L = (line: string) => line
        const layout = [
                L('import type { Metadata } from "next"'),
                L('import { orgamiConfig } from "@/orgami.config"'),
                L('import "./globals.css"'),
                L(""),
                L("export const metadata: Metadata = {"),
                L('\ttitle: "Orgami Pro Template",'),
                L('\tdescription: "Standalone Orgami Pro landing page template.",'),
                L("}"),
                L(""),
                L("/** orgami knobs injected as CSS variables before any component renders */"),
                L("const orgamiVars = {"),
                L('\t"--orgami-accent": orgamiConfig.accent.value,'),
                L('\t"--orgami-radius": orgamiConfig.radius + "rem",'),
                L("} as React.CSSProperties"),
                L(""),
                L("export default function RootLayout({ children }: { children: React.ReactNode }) {"),
                L("\treturn ("),
                L('\t\t<html lang="en" className="dark">'),
                L("\t\t\t<body style={orgamiVars}>{children}</body>"),
                L("\t\t</html>"),
                L("\t)"),
                L("}"),
        ].join("\n")
        writeFileSync(p, `${layout}\n`)
}

const TEMPLATE_GLOBALS_CSS = `/* Orgami Pro template — Tweakcn-compatible OKLCH tokens (light + dark). */
@import "tailwindcss";

:root, .dark {
        --background: oklch(0.18 0.014 262);
        --foreground: oklch(0.97 0.002 262);
        --card: oklch(0.21 0.016 262);
        --card-foreground: oklch(0.97 0.002 262);
        --popover: oklch(0.21 0.016 262);
        --popover-foreground: oklch(0.97 0.002 262);
        --primary: oklch(0.62 0.19 268);
        --primary-foreground: oklch(0.985 0 0);
        --secondary: oklch(0.26 0.02 262);
        --secondary-foreground: oklch(0.97 0.002 262);
        --muted: oklch(0.26 0.02 262);
        --muted-foreground: oklch(0.66 0.02 262);
        --accent: oklch(0.26 0.02 262);
        --accent-foreground: oklch(0.97 0.002 262);
        --destructive: oklch(0.63 0.21 25);
        --border: rgba(255, 255, 255, 0.08);
        --input: rgba(255, 255, 255, 0.10);
        --ring: oklch(0.62 0.19 268);
        --radius: 0.75rem;
        /* orgami signature tokens (overridden by src/orgami.config.ts at runtime) */
        --orgami-accent: #818CF8;
        --orgami-accent-ring: #38BDF8;
        --orgami-accent-foreground: #06070A;
}

/* Archival Paper polarity — add class="light" on <html> or flip at runtime */
.light {
        --background: oklch(0.965 0.008 95);
        --foreground: oklch(0.235 0.005 80);
        --card: oklch(0.982 0.005 95);
        --card-foreground: oklch(0.235 0.005 80);
        --popover: oklch(0.982 0.005 95);
        --popover-foreground: oklch(0.235 0.005 80);
        --primary: oklch(0.62 0.19 268);
        --primary-foreground: oklch(0.985 0 0);
        --secondary: oklch(0.94 0.008 95);
        --secondary-foreground: oklch(0.235 0.005 80);
        --muted: oklch(0.94 0.008 95);
        --muted-foreground: oklch(0.52 0.01 80);
        --accent: oklch(0.94 0.008 95);
        --accent-foreground: oklch(0.235 0.005 80);
        --destructive: oklch(0.63 0.21 25);
        --border: oklch(0.88 0.008 95);
        --input: oklch(0.86 0.01 95);
        --ring: oklch(0.62 0.19 268);
        --radius: 0.75rem;
}

@theme inline {
        --color-background: var(--background);
        --color-foreground: var(--foreground);
        --color-card: var(--card);
        --color-card-foreground: var(--card-foreground);
        --color-popover: var(--popover);
        --color-popover-foreground: var(--popover-foreground);
        --color-primary: var(--primary);
        --color-primary-foreground: var(--primary-foreground);
        --color-secondary: var(--secondary);
        --color-secondary-foreground: var(--secondary-foreground);
        --color-muted: var(--muted);
        --color-muted-foreground: var(--muted-foreground);
        --color-accent: var(--accent);
        --color-accent-foreground: var(--accent-foreground);
        --color-destructive: var(--destructive);
        --color-border: var(--border);
        --color-input: var(--input);
        --color-ring: var(--ring);
        --radius-sm: calc(var(--radius) - 4px);
        --radius-md: calc(var(--radius) - 2px);
        --radius-lg: var(--radius);
        --radius-xl: calc(var(--radius) + 4px);
}

* {
        border-color: var(--border);
}

body {
        background: var(--background);
        color: var(--foreground);
        font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
`

function TEMPLATE_README(spec: TemplateSpec, deps: string[], gsapUsed: boolean): string {
        const depLines = deps.map((d) => `- \`${d}@${VERSIONS[d]}\``).join("\n")
        return `# ${spec.manifest.title} — Orgami Pro standalone template

${spec.manifest.description}

## Quick start

\`\`\`bash
pnpm install
pnpm dev      # http://localhost:3000
\`\`\`

Production build (verified for this template family):

\`\`\`bash
pnpm typecheck
pnpm build
\`\`\`

## What's inside

- \`src/components/${spec.slug}.tsx\` — the full landing page (self-contained block)
- \`src/components/*.tsx\` — the Orgami free components the page composes (MIT)
- \`src/app/globals.css\` — Tweakcn-compatible OKLCH tokens, light + dark polarity
- \`src/orgami.config.ts\` — central knobs (accent, radius, shader uniforms)

## Theming

Every Orgami component reads CSS variables (\`--card\`, \`--orgami-accent\`, …), so the
page retunes instantly when you edit \`src/orgami.config.ts\` (accent, radius) or the
tokens in \`globals.css\` — paste any Tweakcn export and it keeps working.

## Dependencies

${depLines}

## License

- Orgami Pro components: commercial license — active $149 lifetime license required.
  You may use them in unlimited client and commercial projects; do not resell or
  redistribute the source itself.
${gsapUsed ? "- GSAP: installed from npm at runtime, NEVER bundled in this repository — GSAP is used under the GSAP Standard License (https://gsap.com/pricing/). Free for production use; join Club GSAP for bonus plugins.\n" : ""}- Orgami free components (\`src/components\` except the page): MIT.

## Deploy

\`\`\`bash
# Vercel
pnpm dlx vercel

# Cloudflare (Workers static assets)
pnpm build && pnpm dlx wrangler pages deploy .next --project-name ${spec.slug}
\`\`\`

Questions: https://orgami.paragon.et — docs & isolated previews for every item.
`
}

// ------------------------------- main -------------------------------

const outRoot = join(ROOT, "dist/templates")
rmSync(outRoot, { recursive: true, force: true })
mkdirSync(outRoot, { recursive: true })

const manifestsDir = join(ROOT, "registry/manifests")
const specs = readdirSync(manifestsDir)
        .map((f) => join(manifestsDir, f))
        .map(buildSpec)
        .filter((s): s is TemplateSpec => s !== null)

if (specs.length === 0) {
        console.error("package-templates: no Class 3 pro page sources present in this checkout")
        process.exit(1)
}

const built: string[] = []
for (const spec of specs) {
        const outDir = join(outRoot, spec.slug)
        mkdirSync(outDir, { recursive: true })
        const sources = writeTemplate(spec, outDir)
        writeFileSync(join(outDir, "src/components/.orgami-sources.txt"), sources.map((s) => s.path).join("\n"))
        console.log(
                `template built: dist/templates/${spec.slug} (${sources.length} orgami sources, page ${basename(spec.pageFile)})`,
        )
        built.push(spec.slug)
}

// zip artifacts
for (const slug of built) {
        execFileSync("zip", ["-qr", join(outRoot, `${slug}.zip`), "."], { cwd: join(outRoot, slug) })
        console.log(`zip: dist/templates/${slug}.zip`)
}

// ------------------- mandatory standalone smoke gate -------------------
// kanso-dev (flagship) must install + typecheck + build completely alone.
if (process.argv.includes("--smoke")) {
        const slug = "kanso-dev"
        const dir = join(outRoot, slug)
        if (!existsSync(dir)) {
                console.error(`smoke gate: dist/templates/${slug} missing`)
                process.exit(1)
        }
        console.log(`smoke gate: installing ${slug} standalone…`)
        const t0 = Date.now()
        execFileSync("pnpm", ["install", "--silent"], { cwd: dir, stdio: "inherit" })
        execFileSync("pnpm", ["exec", "tsc", "--noEmit"], { cwd: dir, stdio: "inherit" })
        execFileSync("pnpm", ["build"], { cwd: dir, stdio: "inherit" })
        console.log(`smoke gate: ${slug} PASSED standalone install+tsc+build in ${Math.round((Date.now() - t0) / 1000)}s`)
}
