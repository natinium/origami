import type { Metadata } from "next"
import { Footer } from "@/components/site/footer"
import { Navbar } from "@/components/site/navbar"

export const metadata: Metadata = {
	title: "Setup",
	description: "CLI, components.json, Base UI vs Radix, MCP init and Polar portal guide.",
}

function Code({ children }: { children: string }) {
	return (
		// biome-ignore lint/a11y/useAriaPropsSupportedByRole: pre gets an accessible name as a scrollable code region (WCAG 2.1.1)
		<pre
			className="border-specular tabular overflow-x-auto rounded-xl bg-card p-4 font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--origami-accent-ink)]"
			// biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard access to the scrollable code region (WCAG 2.1.1)
			tabIndex={0}
			aria-label="Install command, horizontally scrollable"
			data-code
		>
			{children}
		</pre>
	)
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
	return (
		<section className="border-specular grid gap-3 rounded-2xl bg-card p-6" data-testid={`setup-step-${n}`}>
			<h2 className="flex items-baseline gap-3 text-lg font-semibold tracking-tight">
				<span className="tabular font-mono text-xs" style={{ color: "var(--origami-accent-ink)" }}>
					{n}
				</span>
				{title}
			</h2>
			<div className="grid gap-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
		</section>
	)
}

export default function SetupPage() {
	return (
		<>
			<Navbar />
			<main className="flex-1">
				<div className="mx-auto grid w-full max-w-3xl gap-6 px-5 pt-14 pb-24">
					<header className="grid gap-3 pb-4">
						<h1 className="text-4xl font-bold tracking-tight">
							<span className="font-display" style={{ color: "var(--origami-accent-ink)" }}>
								Setup
							</span>{" "}
							in five steps
						</h1>
						<p className="text-muted-foreground">CLI, theme, dual primitive styles, MCP and the Polar portal.</p>
					</header>

					<Step n="01" title="Install the CLI + theme">
						<p>Add the Origami theme first — it carries the full Obsidian Fold / Archival Paper token set.</p>
						<Code>{`npx shadcn@latest add "https://origami.paragon.et/r/theme.json?preset=obsidian&accent=sapphire&radius=0.75"`}</Code>
					</Step>

					<Step n="02" title="Install free components">
						<p>No account, no key. Every free item installs from the public registry.</p>
						<Code>{`npx shadcn@latest add @origami/fold-card @origami/hold-confirm @origami/paper-aurora`}</Code>
					</Step>

					<Step n="03" title="Choose your primitive style (Base UI vs Radix)">
						<p>
							Origami authors primitives twice against one verified contract. Point{" "}
							<code className="font-mono">components.json</code> at the style you use:
						</p>
						<Code>{`{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "base-nova",
  "base": "base-ui",          // primary  — @base-ui/react
  // or "base": "radix"      // secondary — radix-ui
  "registries": {
    "@origami": { "url": "https://origami.paragon.et/r/free/{name}.json" }
  }
}`}</Code>
						<p>
							Radix variant items live at <code className="font-mono">/r/free/radix/&#123;name&#125;.json</code>. The
							exported signatures are identical — a CI contract check fails if they ever drift.
						</p>
					</Step>

					<Step n="04" title="Configure Pro + MCP">
						<p>
							After buying Pro, paste your <code className="font-mono">ORIGAMI-…</code> license key from the Polar
							customer portal into components.json, then init the Origami MCP server for Claude Code / Cursor / Codex:
						</p>
						<Code>{`// components.json — Pro namespace (Bearer license, zero redirects)
"registries": {
  "@origami": { "url": "https://origami.paragon.et/r/free/{name}.json" },
  "@origami-pro": {
    "url": "https://origami.paragon.et/r/pro/{name}.json",
    "headers": { "Authorization": "Bearer ORIGAMI-YOUR-KEY" }
  }
}`}</Code>
						<Code>{`npx shadcn@latest mcp init --client claude-code   # or cursor / codex`}</Code>
					</Step>

					<Step n="05" title="Polar customer portal">
						<p>
							Your license keys, .zip bundles, invoices and the private templates repo all live in the Polar portal at{" "}
							<code className="font-mono">polar.sh/&#123;org&#125;/portal</code> — no password database on our side,
							ever.
						</p>
						<p className="font-mono text-xs">
							[AWAITING FOUNDER POLAR KEYS] — checkout activates when the Polar org is connected.
						</p>
					</Step>
				</div>
			</main>
			<Footer />
		</>
	)
}
