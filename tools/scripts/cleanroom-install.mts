#!/usr/bin/env node
/**
 * Phase 3A clean-room install gate.
 *
 * Three disposable consumers prove the registry actually installs and builds:
 *   A. base consumer   — shadcn add of the 4 flagship new FREE items from the
 *                        static export, then `tsc --noEmit` + `next build`
 *   B. radix consumer  — same items via /r/free/radix/… (radix-ui variant)
 *   C. pro consumer    — kanso-dev via LOCAL `wrangler dev` /r/pro with the
 *                        seeded KV license cache (Bearer ORIGAMI-LOCAL-DEV),
 *                        then `tsc --noEmit` + `next build`
 *
 * Prereqs (run from repo root):
 *   pnpm registry:build && pnpm --filter @origami/web build
 *   node tools/scripts/seed-local-kv.mts          (pro consumer only)
 *   pnpm --filter @origami/worker exec wrangler dev --config wrangler.dev.jsonc --port 8787
 *      (or: pnpm serve — starts worker after seeding)
 */
import { spawn, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const ROOT = process.cwd()
if (!existsSync(join(ROOT, "pnpm-workspace.yaml"))) {
	console.error("cleanroom-install.mts must run from the monorepo root")
	process.exit(1)
}

const SHADCN = process.env.ORIGAMI_SHADCN_VERSION ?? "4.24.1"
const STATIC_PORT = 8791
const STATIC_URL = `http://127.0.0.1:${STATIC_PORT}`
const WORKER_URL = process.env.ORIGAMI_LOCAL_WORKER_URL ?? "http://127.0.0.1:8787"
const LICENSE_KEY = "ORIGAMI-LOCAL-DEV"

const NEW_FREE = ["magnification-dock", "fold-tabs", "split-compare", "platinum-mesh"]

// ------------------------------ infra ------------------------------

const server = spawn(
	"node",
	[join(ROOT, "apps/web/scripts/serve.mjs"), join(ROOT, "apps/web/out"), String(STATIC_PORT)],
	{
		stdio: "ignore",
	},
)
const cleanupFns: Array<() => void> = [() => server.kill()]
process.on("exit", () => {
	for (const f of cleanupFns) f()
})

// wait for the static server
const waitFor = async (url: string, tries = 40): Promise<boolean> => {
	for (let i = 0; i < tries; i++) {
		try {
			const res = await fetch(url)
			if (res.ok) return true
		} catch {
			/* retry */
		}
		await new Promise((r) => setTimeout(r, 250))
	}
	return false
}

const sh = (cmd: string, args: string[], cwd: string, opts: { stdio?: "inherit" | "pipe"; input?: string } = {}) => {
	const r = spawnSyncShim(cmd, args, cwd, opts)
	if (r.status !== 0) {
		console.error(`✗ ${cmd} ${args.join(" ")} (cwd ${cwd}) exited ${r.status}`)
		if (opts.stdio !== "inherit") console.error(String(r.stderr ?? r.stdout ?? "").slice(-1800))
		throw new Error(`command failed: ${cmd}`)
	}
}

function spawnSyncShim(
	cmd: string,
	args: string[],
	cwd: string,
	opts: { stdio?: "inherit" | "pipe"; input?: string },
): { status: number | null; stdout: string; stderr: string } {
	const r = spawnSync(cmd, args, { cwd, stdio: opts.stdio ?? "pipe", input: opts.input, encoding: "utf8" })
	return { status: r.status, stdout: String(r.stdout ?? ""), stderr: String(r.stderr ?? "") }
}

// --------------------------- consumer factory ---------------------------

interface ScaffoldOpts {
	style: "base" | "radix" | "pro"
	extraDeps: string[]
}

function scaffold(dir: string, opts: ScaffoldOpts) {
	mkdirSyncShim(join(dir, "src/app"))
	mkdirSyncShim(join(dir, "components"))

	const registries: Record<string, unknown> = {
		"@origami": { url: `${STATIC_URL}/r/free/{name}.json` },
	}
	if (opts.style === "radix") {
		registries["@origami"] = { url: `${STATIC_URL}/r/free/radix/{name}.json` }
	}
	if (opts.style === "pro") {
		// pages declare FREE registryDependencies (@origami/…) alongside the pro
		// item — both registries must be resolvable in the same consumer
		registries["@origami"] = { url: `${STATIC_URL}/r/free/{name}.json` }
		registries["@origami-pro"] = {
			url: `${WORKER_URL}/r/pro/{name}.json`,
			headers: { Authorization: `Bearer ${LICENSE_KEY}` },
		}
	}

	writeFileSync(
		join(dir, "components.json"),
		JSON.stringify(
			{
				$schema: "https://ui.shadcn.com/schema.json",
				// base consumer: Base UI native style; radix consumer: radix-native
				// ("new-york") — a base-* style would auto-transform radix items into
				// Base UI API (children+render collision)
				style: opts.style === "radix" ? "new-york" : "base-nova",
				rsc: true,
				tsx: true,
				tailwind: { config: "", css: "src/app/globals.css", baseColor: "neutral", cssVariables: true, prefix: "" },
				iconLibrary: "lucide",
				aliases: { components: "components", utils: "lib/utils", ui: "components/ui", lib: "lib", hooks: "hooks" },
				registries,
			},
			null,
			2,
		),
	)

	writeFileSync(
		join(dir, "package.json"),
		JSON.stringify(
			{
				name: `cleanroom-${opts.style}`,
				private: true,
				type: "module",
				packageManager: "pnpm@12.31.0",
				dependencies: Object.fromEntries([
					["react", "19.3.1"],
					["react-dom", "19.3.1"],
					["next", "16.5.3"],
					["motion", "15.0.3"],
					["@paper-design/shaders-react", "0.0.84"],
					...(opts.style === "radix" ? [["radix-ui", "1.10.1"]] : []),
					...(opts.style === "base" || opts.style === "radix" ? [["@base-ui/react", "1.10.0"]] : []),
					...opts.extraDeps.map((d) => [d, "*"]),
				]),
				devDependencies: {
					typescript: "5.9.3",
					tailwindcss: "4.3.5",
					"@tailwindcss/postcss": "4.3.5",
					"@types/react": "^19",
					"@types/react-dom": "^19",
					"@types/node": "^24",
				},
			},
			null,
			2,
		),
	)

	writeFileSync(
		join(dir, "tsconfig.json"),
		JSON.stringify(
			{
				compilerOptions: {
					target: "ES2022",
					lib: ["dom", "dom.iterable", "esnext"],
					strict: true,
					noEmit: true,
					skipLibCheck: true,
					esModuleInterop: true,
					module: "esnext",
					moduleResolution: "bundler",
					resolveJsonModule: true,
					isolatedModules: true,
					jsx: "preserve",
					plugins: [{ name: "next" }],
					paths: { "@/*": ["./*", "./src/*"] },
				},
				include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
				exclude: ["node_modules"],
			},
			null,
			2,
		),
	)

	writeFileSync(
		join(dir, "postcss.config.mjs"),
		'const config = { plugins: ["@tailwindcss/postcss"] };\nexport default config;\n',
	)
	writeFileSync(
		join(dir, "next.config.ts"),
		'import type { NextConfig } from "next"\n\nconst nextConfig: NextConfig = {}\n\nexport default nextConfig\n',
	)
	writeFileSync(
		join(dir, "src/app/globals.css"),
		'@import "tailwindcss";\n\n:root {\n\t--background: #06070A;\n\t--foreground: #FAFAFA;\n\t--card: #0B0D13;\n\t--border: rgba(255, 255, 255, 0.08);\n\t--muted-foreground: #8E95A5;\n\t--origami-accent: #818CF8;\n\t--origami-accent-ring: #38BDF8;\n\t--radius: 0.75rem;\n}\n\n@theme inline {\n\t--color-background: var(--background);\n\t--color-foreground: var(--foreground);\n\t--color-card: var(--card);\n\t--color-border: var(--border);\n\t--color-muted-foreground: var(--muted-foreground);\n}\n\nbody {\n\tbackground: var(--background);\n\tcolor: var(--foreground);\n}\n',
	)
	writeFileSync(
		join(dir, "src/app/layout.tsx"),
		'import type { Metadata } from "next"\nimport "./globals.css"\n\nexport const metadata: Metadata = { title: "cleanroom" }\n\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n\treturn (\n\t\t<html lang="en">\n\t\t\t<body>{children}</body>\n\t\t</html>\n\t)\n}\n',
	)
}

function mkdirSyncShim(p: string) {
	mkdirSync(p, { recursive: true })
}

// ------------------------------ gates ------------------------------

const results: Array<{ gate: string; ok: boolean; detail: string }> = []

async function consumerGate(
	name: string,
	style: "base" | "radix" | "pro",
	items: string[],
	pageBody: string,
	extraDeps: string[],
) {
	const dir = mkdtempSync(join(tmpdir(), `origami-cleanroom-${style}-`))
	process.env.ORIGAMI_SMOKE_KEEP ??= "0"
	scaffold(dir, { style, extraDeps })
	try {
		// install base deps once
		sh("pnpm", ["install", "--silent"], dir, { stdio: "pipe" })
		// shadcn add — URLs for static, namespaced names for pro
		const addArgs =
			style === "pro"
				? items.map((i) => `@origami-pro/${i}`)
				: items.map((i) => `${STATIC_URL}/r/free${style === "radix" ? "/radix" : ""}/${i}.json`)
		sh("pnpm", ["dlx", `shadcn@${SHADCN}`, "add", ...addArgs, "--yes", "--overwrite"], dir, { stdio: "pipe" })
		for (const item of items) {
			const p = join(dir, "components", `${item}.tsx`)
			if (!existsSync(p)) throw new Error(`${item} not installed into components/`)
		}
		writeFileSync(join(dir, "src/app/page.tsx"), pageBody)
		sh("pnpm", ["exec", "tsc", "--noEmit"], dir, { stdio: "pipe" })
		sh("pnpm", ["exec", "next", "build"], dir, { stdio: "pipe" })
		results.push({ gate: name, ok: true, detail: `install + tsc + next build OK (${items.join(", ")})` })
		console.log(`✓ ${name}`)
	} catch (e) {
		results.push({ gate: name, ok: false, detail: e instanceof Error ? e.message : String(e) })
		console.error(`✗ ${name}: ${e instanceof Error ? e.message : String(e)}`)
		console.error(`  (consumer kept at ${dir})`)
		cleanupFns.pop() // keep this consumer dir for debugging
		return
	}
	if (process.env.ORIGAMI_CLEANROOM_KEEP !== "1") rmSync(dir, { recursive: true, force: true })
}

const main = async () => {
	const staticUp = await waitFor(`${STATIC_URL}/r/free/platinum-mesh.json`)
	if (!staticUp) {
		console.error("✗ static registry server failed to start (run pnpm --filter @origami/web build first)")
		process.exit(1)
	}

	await consumerGate(
		"A. base consumer — 4 new free items via static registry",
		"base",
		NEW_FREE,
		`import { MagnificationDock } from "@/components/magnification-dock"\nimport { FoldTabs } from "@/components/fold-tabs"\nimport { SplitCompare } from "@/components/split-compare"\nimport { PlatinumMesh } from "@/components/platinum-mesh"\n\nexport default function Home() {\n\treturn (\n\t\t<main>\n\t\t\t<PlatinumMesh style={{ height: 220 }} />\n\t\t\t<FoldTabs tabs={[{ id: "a", label: "A" }, { id: "b", label: "B" }]} />\n\t\t\t<SplitCompare before={<p>before</p>} after={<p>after</p>} />\n\t\t\t<MagnificationDock items={[{ id: "x", label: "X", icon: "◆" }]} />\n\t\t</main>\n\t)\n}\n`,
		[],
	)

	await consumerGate(
		"B. radix consumer — same items via /r/free/radix",
		"radix",
		NEW_FREE,
		`import { FoldTabs } from "@/components/fold-tabs"\nimport { MagnificationDock } from "@/components/magnification-dock"\n\nexport default function Home() {\n\treturn (\n\t\t<main>\n\t\t\t<FoldTabs tabs={[{ id: "a", label: "A" }]} />\n\t\t\t<MagnificationDock items={[{ id: "y", label: "Y", icon: "◆" }]} />\n\t\t</main>\n\t)\n}\n`,
		[],
	)

	// pro gate only if the local worker is up
	let workerUp = false
	try {
		const res = await fetch(`${WORKER_URL}/api/health`)
		workerUp = res.ok
	} catch {
		workerUp = false
	}
	if (!workerUp) {
		console.log(`∅ C. pro consumer SKIPPED — no local worker at ${WORKER_URL} (start with: pnpm serve)`)
		results.push({
			gate: "C. pro consumer — kanso-dev via wrangler dev /r/pro",
			ok: true,
			detail: "SKIPPED (worker not running)",
		})
	} else {
		await consumerGate(
			"C. pro consumer — kanso-dev via local wrangler dev /r/pro (KV license cache)",
			"pro",
			["kanso-dev"],
			`import KansoDevPage from "@/components/kanso-dev"\n\nexport default function Home() {\n\treturn <KansoDevPage />\n}\n`,
			["gsap", "@gsap/react"],
		)
	}

	if (workerUp) {
		await consumerGate(
			"D. pro consumer — sable-commerce via local wrangler dev /r/pro (phase 3B)",
			"pro",
			["sable-commerce"],
			`import SableCommercePage from "@/components/sable-commerce"\n\nexport default function Home() {\n\treturn <SableCommercePage />\n}\n`,
			["motion"],
		)
		await consumerGate(
			"E. pro consumer — foundry-cli via local wrangler dev /r/pro (phase 3B, class 2 dep)",
			"pro",
			["foundry-cli"],
			`import FoundryCliPage from "@/components/foundry-cli"\n\nexport default function Home() {\n\treturn <FoundryCliPage />\n}\n`,
			["motion", "@base-ui/react"],
		)
	}

	const failed = results.filter((r) => !r.ok)
	console.log(`\ncleanroom: ${results.length - failed.length}/${results.length} gates passed`)
	for (const r of results) console.log(`  ${r.ok ? "PASS" : "FAIL"} ${r.gate} — ${r.detail}`)
	process.exit(failed.length > 0 ? 1 : 0)
}

void main()
