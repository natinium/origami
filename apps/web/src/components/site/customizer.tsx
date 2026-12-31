"use client"

import { useEffect, useRef, useState } from "react"
import { PRESET_META, type PresetId, presetPreviewVars } from "../../lib/theme-presets"

const SITE = "https://origami.paragon.et"

/**
 * Tweakcn-style Theme & Shader Customizer bar — drives live preview CSS vars
 * and emits a real `shadcn add` command against the Worker's dynamic
 * registry:theme route.
 *
 * Phase 3A wiring: the embedded /preview iframe (fold-starter playground AND
 * compiled Pro landing pages) receives every change via postMessage({type:
 * "origami-theme"}) and re-tokens instantly; the standalone link carries the
 * same theme as query params for /preview/<any-slug>.
 */
export function CustomizerBar() {
	const [preset, setPreset] = useState<PresetId>("obsidian")
	const [accent, setAccent] = useState<"sapphire" | "vermilion" | "platinum">("sapphire")
	const [radius, setRadius] = useState(0.75)
	const [copied, setCopied] = useState(false)
	const iframeRef = useRef<HTMLIFrameElement>(null)

	const pushTheme = () => {
		iframeRef.current?.contentWindow?.postMessage({ type: "origami-theme", preset, accent, radius }, "*")
	}
	useEffect(() => {
		pushTheme()
	}, [preset, accent, radius])

	const accents: Record<string, string> = {
		sapphire: "#818CF8",
		vermilion: "#E84D24",
		platinum: "#E4E4E7",
	}

	const url = `${SITE}/r/theme.json?preset=${preset}&accent=${accent}&radius=${radius}`
	const cmd = `npx shadcn@latest add "${url}"`

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(cmd)
			setCopied(true)
			window.setTimeout(() => setCopied(false), 1600)
		} catch {
			/* clipboard unavailable */
		}
	}

	return (
		<section className="border-b border-border" data-testid="customizer">
			<div className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-20">
				<div className="grid gap-2">
					<h2 className="text-3xl font-bold tracking-tight">Theme & shader customizer</h2>
					<p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
						Compose a preset, accent and radius — the Worker emits a real{" "}
						<code className="font-mono">registry:theme</code> item at <code className="font-mono">/r/theme.json</code>,
						so the command below installs your exact theme.
					</p>
				</div>

				<div
					className="border-specular grid gap-5 rounded-2xl bg-card p-5"
					style={{ ...(presetPreviewVars(preset) as React.CSSProperties), color: "var(--foreground)" }}
				>
					<div className="flex flex-wrap items-center gap-4">
						<div className="flex max-w-full min-w-0 flex-wrap gap-1.5">
							{(Object.keys(PRESET_META) as PresetId[]).map((id) => (
								<button
									key={id}
									type="button"
									onClick={() => setPreset(id)}
									className="ghost-pill border border-border"
									data-active={preset === id || undefined}
								>
									{PRESET_META[id].label}
								</button>
							))}
						</div>
						<div className="flex shrink-0 gap-1.5">
							{Object.entries(accents).map(([id, hex]) => (
								<button
									key={id}
									type="button"
									onClick={() => setAccent(id as typeof accent)}
									aria-label={`${id} accent`}
									className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2"
									style={{
										borderColor: accent === id ? hex : "var(--border)",
										background: `color-mix(in oklab, ${hex} 22%, transparent)`,
										color: hex,
									}}
									data-testid={`accent-${id}`}
								>
									<span className="h-3.5 w-3.5 rounded-full" style={{ background: hex }} />
								</button>
							))}
						</div>
						<label className="flex max-w-full min-w-0 items-center gap-3 font-mono text-xs text-muted-foreground">
							<span className="tabular">radius {radius.toFixed(2)}rem</span>
							<input
								type="range"
								min={0}
								max={1.25}
								step={0.05}
								value={radius}
								onChange={(e) => setRadius(Number(e.target.value))}
								data-testid="customizer-radius"
								className="w-28 max-w-full"
								style={{ accentColor: "var(--origami-accent)" }}
							/>
						</label>
					</div>

					<div
						className="flex flex-wrap items-center gap-3 rounded-xl p-4"
						style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: `${radius}rem` }}
					>
						<span
							className="rounded-md px-2.5 py-1 text-sm font-semibold"
							style={{ background: accents[accent], color: "#06070A", borderRadius: `calc(${radius}rem * 0.6)` }}
						>
							{accent}
						</span>
						<span className="text-sm" style={{ color: "var(--muted-foreground)" }}>
							bone-on-obsidian · radius {radius.toFixed(2)}rem
						</span>
						<code
							className="tabular ml-auto max-w-full min-w-0 rounded-lg border px-3 py-2 font-mono text-[11px] [overflow-wrap:anywhere]"
							style={{
								borderColor: "var(--border)",
								color: "var(--muted-foreground)",
								background: "var(--background)",
							}}
							data-testid="customizer-cmd"
						>
							{copied ? "copied to clipboard ✓" : cmd}
						</code>
						<button
							type="button"
							onClick={copy}
							className="rounded-full px-4 py-2 text-sm font-semibold"
							style={{ background: accents[accent], color: "#06070A" }}
							data-testid="customizer-copy"
						>
							Copy
						</button>
					</div>

					{/* live preview iframe — retokens via postMessage (see preview-client.tsx) */}
					<div className="grid gap-2" data-testid="customizer-live-preview">
						<iframe
							ref={iframeRef}
							src="/preview/fold-starter"
							title="Live component preview"
							onLoad={pushTheme}
							className="h-64 w-full rounded-xl border"
							style={{ borderColor: "var(--border)", background: "var(--background)" }}
							data-testid="customizer-iframe"
						/>
						<a
							className="justify-self-start text-xs underline decoration-dotted"
							href={`/preview/fold-starter?preset=${preset}&accent=${accent}&radius=${radius}`}
							target="_blank"
							rel="noreferrer"
							data-testid="customizer-open-standalone"
						>
							Open standalone preview with this theme
						</a>
					</div>
				</div>
			</div>
		</section>
	)
}
