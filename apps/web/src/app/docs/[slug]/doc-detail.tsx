"use client"

import Link from "next/link"
import { notFound } from "next/navigation"
import { useMemo, useState } from "react"
import { DemoRenderer } from "@/components/docs/demo-loader"
import { UnlockModal, useLicense } from "@/components/docs/unlock"
import { FoldMark, ThemeToggle } from "@/components/site/theme"
import { ALL_ITEMS, CLI_INSTALL, getItem, PROPS_TABLE } from "@/lib/registry"

type Tab = "preview" | "code"
type Viewport = "desktop" | "tablet" | "mobile"
type Pm = "pnpm" | "npm" | "yarn" | "bun"

const VIEWPORT_WIDTHS: Record<Viewport, string> = {
	desktop: "100%",
	tablet: "768px",
	mobile: "390px",
}

export function DocDetail({ slug }: { slug: string }) {
	const item = getItem(slug)
	const [tab, setTab] = useState<Tab>("preview")
	const [viewport, setViewport] = useState<Viewport>("desktop")
	const [pm, setPm] = useState<Pm>("pnpm")
	const [unlockOpen, setUnlockOpen] = useState(false)
	const license = useLicense()

	/* live playground state — manifest controls */
	const initialControls = useMemo(() => {
		const s: Record<string, number | string> = {}
		if (item) for (const c of item.controls) s[c.key] = c.default
		return s
	}, [item])
	const [controls, setControls] = useState(initialControls)

	// the server page statically guards unknown slugs via notFound(); this client
	// guard mirrors it so runtime callers can never render a missing item
	if (!item) notFound()

	const unlocked = item.tier === "free" || Boolean(license.key)
	const props = PROPS_TABLE[item.name] ?? []

	const demoProps: Record<string, number | string | boolean> = { ...controls }
	const demo = item.hasDemo ? <DemoRenderer name={item.name} props={demoProps} /> : <PosterPreview name={item.name} />

	return (
		<div
			className="mx-auto grid w-full max-w-6xl gap-6 px-5 pt-12 pb-24 lg:grid-cols-[220px_1fr]"
			data-testid="doc-detail"
		>
			{/* sidebar */}
			<aside className="hidden lg:block">
				<Sidebar slug={slug} />
			</aside>

			<div className="grid gap-6">
				<header className="grid gap-3">
					<div className="flex items-center gap-2">
						<h1 className="text-3xl font-bold tracking-tight">{item.title}</h1>
						<span
							className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[10px] uppercase"
							style={{ color: item.tier === "pro" ? "var(--origami-accent-ink)" : "var(--muted-foreground)" }}
						>
							{item.tier}
						</span>
						<span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground">
							class {item.class}
						</span>
					</div>
					<p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{item.description}</p>
					{item.dependencies.length ? (
						<p className="font-mono text-xs text-muted-foreground">deps: {item.dependencies.join(" · ")}</p>
					) : null}
				</header>

				{item.tier === "pro" && !unlocked ? (
					<div
						className="grid gap-3 rounded-2xl border p-6"
						style={{
							borderColor: "color-mix(in oklab, var(--origami-accent) 40%, var(--border))",
							background: "color-mix(in oklab, var(--origami-accent) 7%, var(--card))",
						}}
						data-testid="pro-gate"
					>
						<h2 className="text-lg font-semibold tracking-tight">Pro item — source is gated</h2>
						<p className="text-sm leading-relaxed text-muted-foreground">
							Preview is a stylized poster. Unlock with your ORIGAMI- license key to read source tabs and setup snippets
							right here.
						</p>
						<div className="flex flex-wrap gap-2">
							<button
								type="button"
								onClick={() => setUnlockOpen(true)}
								className="rounded-full px-4 py-2 text-sm font-semibold"
								style={{ background: "var(--origami-accent)", color: "#06070A" }}
								data-testid="pro-gate-unlock"
							>
								Unlock with license
							</button>
							<Link
								href="/docs#pricing"
								className="rounded-full border border-border px-4 py-2 text-sm hover:bg-accent"
							>
								Get Pro — $149 lifetime
							</Link>
						</div>
					</div>
				) : null}

				{/* toolbar */}
				<div
					className="border-specular flex flex-wrap items-center gap-2 rounded-xl bg-card px-2 py-2"
					data-testid="doc-toolbar"
				>
					{(["preview", "code"] as Tab[]).map((t) => (
						<button
							key={t}
							type="button"
							onClick={() => setTab(t)}
							className="ghost-pill"
							data-active={tab === t || undefined}
							data-testid={`tab-${t}`}
						>
							{t}
						</button>
					))}
					<span className="mx-1 h-5 w-px bg-border" />
					{(["desktop", "tablet", "mobile"] as Viewport[]).map((v) => (
						<button
							key={v}
							type="button"
							onClick={() => setViewport(v)}
							className="ghost-pill font-mono text-xs"
							data-active={viewport === v || undefined}
							data-testid={`viewport-${v}`}
						>
							{v === "desktop" ? "100%" : VIEWPORT_WIDTHS[v]}
						</button>
					))}
					<span className="ml-auto inline-flex items-center gap-1.5">
						<ThemeToggle />
						<button
							type="button"
							onClick={() => setUnlockOpen(true)}
							className="ghost-pill font-mono text-xs"
							aria-label="License key"
						>
							{license.key ? "key ✓" : "license"}
						</button>
					</span>
				</div>

				{tab === "preview" ? (
					<div className="grid gap-4">
						<div className="border-specular overflow-hidden rounded-2xl bg-background" data-testid="preview-frame-wrap">
							<div
								className="mx-auto transition-all duration-300"
								style={{ width: VIEWPORT_WIDTHS[viewport], maxWidth: "100%" }}
								data-viewport={viewport}
							>
								{demo}
							</div>
						</div>

						{/* live prop controls */}
						{item.controls.length && item.tier === "free" ? (
							<div className="border-specular grid gap-3 rounded-xl bg-card p-4" data-testid="playground-controls">
								<span className="font-mono text-xs tracking-[0.16em] text-muted-foreground uppercase">
									live props — rendered jsx updates as you slide
								</span>
								<div className="flex flex-wrap gap-5">
									{item.controls.map((c) => (
										<label key={c.key} htmlFor={`ctrl-${c.key}`} className="grid min-w-44 gap-1.5">
											<span className="flex justify-between font-mono text-xs text-muted-foreground">
												<span>{c.label}</span>
												<span className="tabular">{controls[c.key]}</span>
											</span>
											{c.kind === "range" ? (
												<input
													type="range"
													min={c.min}
													max={c.max}
													step={c.step}
													value={Number(controls[c.key])}
													onChange={(e) => setControls((s) => ({ ...s, [c.key]: Number(e.target.value) }))}
													style={{ accentColor: "var(--origami-accent)" }}
													data-testid={`control-${c.key}`}
												/>
											) : (
												<select
													value={String(controls[c.key])}
													onChange={(e) => setControls((s) => ({ ...s, [c.key]: e.target.value }))}
													className="rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
												>
													{(c.options ?? []).map((o) => (
														<option key={o} value={o}>
															{o}
														</option>
													))}
												</select>
											)}
										</label>
									))}
								</div>
								<code
									className="tabular w-fit rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs"
									data-testid="playground-snippet"
								>
									{`<${pascal(item.name)} ${Object.entries(controls)
										.map(([k, v]) => (typeof v === "number" ? `${k}={${v}}` : `${k}="${v}"`))
										.join(" ")} />`}
								</code>
							</div>
						) : null}
					</div>
				) : (
					<CodeTabs item={item} pm={pm} onPm={setPm} unlocked={unlocked} onUnlock={() => setUnlockOpen(true)} />
				)}

				{/* props table */}
				{props.length ? (
					<div className="grid gap-3" data-testid="props-table">
						<h2 className="text-xl font-semibold tracking-tight">API — props</h2>
						{/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: generic container gets an accessible name as a scrollable region (WCAG 2.1.1) */}
						<div
							className="border-specular overflow-x-auto rounded-xl"
							// biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard access to the scrollable table region (WCAG 2.1.1)
							tabIndex={0}
							aria-label="API props table, horizontally scrollable"
						>
							<table className="w-full border-collapse text-sm">
								<thead>
									<tr className="bg-accent text-left">
										<th className="px-4 py-2.5 font-mono text-xs font-medium">prop</th>
										<th className="px-4 py-2.5 font-mono text-xs font-medium">type</th>
										<th className="px-4 py-2.5 font-mono text-xs font-medium">required</th>
										<th className="px-4 py-2.5 font-mono text-xs font-medium">description</th>
									</tr>
								</thead>
								<tbody>
									{props.map((p) => (
										<tr key={p.name} className="border-t border-border">
											<td className="px-4 py-2.5 font-mono text-xs">{p.name}</td>
											<td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{p.type}</td>
											<td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">
												{p.optional ? "no" : "yes"}
											</td>
											<td className="px-4 py-2.5 text-xs text-muted-foreground">{p.doc || "—"}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
						<p className="font-mono text-[11px] text-muted-foreground">
							auto-extracted from source via the TypeScript compiler (component-props.json)
						</p>
					</div>
				) : null}

				{/* AI prompt copy */}
				{item.aiPrompt && item.tier === "free" ? <AiPromptCopy prompt={item.aiPrompt} /> : null}
			</div>

			<UnlockModal open={unlockOpen} onClose={() => setUnlockOpen(false)} license={license} />
		</div>
	)
}

function PosterPreview({ name }: { name: string }) {
	return (
		<div className="grid min-h-72 place-items-center p-8" data-testid="poster-preview">
			<div className="grid justify-items-center gap-3 text-center">
				<FoldMark size={34} />
				<p className="font-mono text-sm text-muted-foreground">{name} — pro preview poster</p>
				<p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
					The live render is available in the Pro showcase. Install it through the gated registry to run the real thing.
				</p>
			</div>
		</div>
	)
}

function CodeTabs({
	item,
	pm,
	onPm,
	unlocked,
	onUnlock,
}: {
	item: ReturnType<typeof getItem> & {}
	pm: Pm
	onPm: (p: Pm) => void
	unlocked: boolean
	onUnlock: () => void
}) {
	const [copied, setCopied] = useState<string | null>(null)
	const cmd = CLI_INSTALL(item, pm)
	const src = item.tier === "free" ? { source: "see /r/free/" } : null

	return (
		<div className="grid gap-3" data-testid="code-tabs">
			<div className="flex flex-wrap items-center gap-2">
				{(["pnpm", "npm", "yarn", "bun"] as Pm[]).map((p) => (
					<button
						key={p}
						type="button"
						onClick={() => onPm(p)}
						className="ghost-pill font-mono text-xs"
						data-active={pm === p || undefined}
					>
						{p}
					</button>
				))}
			</div>
			<CopyBlock content={cmd} onCopy={setCopied} copied={copied === cmd} testid="cli-install" />
			<div className="border-specular rounded-xl bg-card p-4">
				<p className="font-mono text-xs text-muted-foreground">
					files: registry/{item.class === 2 ? "primitives" : item.class === 3 ? "pages" : "shared"}/{item.name}.tsx →
					components/{item.name}.tsx
				</p>
				{item.registryDependencies.length ? (
					<p className="mt-1 font-mono text-xs text-muted-foreground">
						registryDependencies: {item.registryDependencies.join(", ")}
					</p>
				) : null}
				{unlocked ? (
					src ? (
						<p className="mt-3 text-xs text-muted-foreground">
							Full source ships inline in the registry item — open the JSON at{" "}
							<code className="font-mono">/r/free/{item.name}.json</code> or install it.
						</p>
					) : (
						<p className="mt-3 text-xs leading-relaxed text-muted-foreground" data-testid="pro-source-note">
							[AWAITING FOUNDER POLAR KEYS] Pro source tabs activate once the private registry has your license key —
							then this panel renders the file inline.
						</p>
					)
				) : (
					<button
						type="button"
						onClick={onUnlock}
						className="mt-3 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold"
						data-testid="code-unlock-cta"
					>
						Unlock source with license
					</button>
				)}
			</div>
		</div>
	)
}

function CopyBlock({
	content,
	onCopy,
	copied,
	testid,
}: {
	content: string
	onCopy: (c: string) => void
	copied: boolean
	testid: string
}) {
	return (
		<button
			type="button"
			onClick={() => {
				navigator.clipboard.writeText(content).catch(() => {})
				onCopy(content)
			}}
			className="border-specular tabular w-full rounded-xl bg-card px-4 py-3 text-left font-mono text-xs transition-colors hover:bg-accent"
			data-testid={testid}
		>
			<span className="select-none" style={{ color: "var(--origami-accent-ink)" }}>
				${" "}
			</span>
			{content}
			<span className="float-right text-[10px] tracking-wider text-muted-foreground uppercase">
				{copied ? "copied" : "copy"}
			</span>
		</button>
	)
}

function AiPromptCopy({ prompt }: { prompt: string }) {
	const [copied, setCopied] = useState(false)
	return (
		<div className="border-specular grid gap-2 rounded-xl bg-card p-4" data-testid="ai-prompt">
			<span className="font-mono text-xs tracking-[0.16em] text-muted-foreground uppercase">AI prompt</span>
			<p className="text-sm leading-relaxed text-muted-foreground">{prompt}</p>
			<button
				type="button"
				onClick={() => {
					navigator.clipboard.writeText(prompt).catch(() => {})
					setCopied(true)
					window.setTimeout(() => setCopied(false), 1500)
				}}
				className="w-fit rounded-full border border-border px-4 py-1.5 text-xs font-semibold"
				data-testid="copy-ai-prompt"
			>
				{copied ? "Copied ✓" : "Copy AI prompt"}
			</button>
		</div>
	)
}

function Sidebar({ slug }: { slug: string }) {
	return (
		<nav className="grid gap-1 text-sm" data-testid="docs-sidebar" aria-label="Docs">
			<span className="px-3 pb-2 font-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
				components
			</span>
			{ALL_ITEMS.map((i) => (
				<Link
					key={i.slug}
					href={`/docs/${i.slug}`}
					className="flex items-center justify-between rounded-lg px-3 py-1.5 transition-colors hover:bg-accent"
					style={i.slug === slug ? { background: "var(--accent)" } : undefined}
					data-testid={`sidebar-${i.slug}`}
				>
					<span className="truncate">{i.title}</span>
					<span
						className="ml-2 shrink-0 font-mono text-[10px]"
						style={{ color: i.tier === "pro" ? "var(--origami-accent-ink)" : "var(--muted-foreground)" }}
					>
						{i.tier}
					</span>
				</Link>
			))}
		</nav>
	)
}

function pascal(slug: string): string {
	return slug
		.split("-")
		.map((s) => s.charAt(0).toUpperCase() + s.slice(1))
		.join("")
}
