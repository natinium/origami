"use client"

import Link from "next/link"
import { useState } from "react"
import type { PresetId } from "../../lib/theme-presets"
import { PRESET_META, presetPreviewVars } from "../../lib/theme-presets"

const CLI = "npx shadcn@latest add @origami/fold-card"

export function Hero() {
	const [preset, setPreset] = useState<PresetId>("obsidian")
	const [copied, setCopied] = useState(false)

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(CLI)
			setCopied(true)
			window.setTimeout(() => setCopied(false), 1600)
		} catch {
			/* clipboard unavailable */
		}
	}

	return (
		<section
			className="relative overflow-hidden border-b border-border"
			style={presetPreviewVars(preset) as React.CSSProperties}
			data-testid="hero"
			data-preset={preset}
		>
			{/* ambient shader-grade gradient (pure CSS — zero WebGL on marketing) */}
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0"
				style={{
					background:
						"radial-gradient(90% 70% at 70% 0%, color-mix(in oklab, var(--origami-accent) 26%, transparent), transparent 60%), radial-gradient(60% 55% at 10% 90%, color-mix(in oklab, var(--origami-accent-ring) 14%, transparent), transparent 65%)",
					transition: "background 400ms ease",
				}}
			/>
			<div className="relative mx-auto grid w-full max-w-6xl gap-10 px-5 pt-20 pb-24 md:pt-28">
				<div className="grid gap-5">
					<span className="border-specular inline-flex w-fit items-center gap-2 rounded-full bg-card/60 px-3 py-1 font-mono text-xs text-muted-foreground">
						<span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: "var(--origami-accent)" }} />
						shadcn registry · Base UI + Radix · free MIT tier
					</span>
					<h1 className="max-w-3xl text-5xl leading-[1.02] font-bold tracking-tighter text-balance md:text-7xl">
						<span className="text-masked-fold">Fold interfaces</span>
						<br />
						<span className="text-masked-fold">like </span>
						<span className="font-display" style={{ color: "var(--origami-accent-ink)" }}>
							paper.
						</span>
					</h1>
					<p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
						Studio-grade motion components, WebGL shaders and accessible UI primitives — installable in one command,
						themeable to the token, and shipped with the craft your product deserves.
					</p>
					<div className="flex flex-wrap items-center gap-3 pt-2">
						<Link
							href="/docs"
							className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
							style={{ background: "var(--origami-accent)", color: "#06070A" }}
						>
							Browse components
						</Link>
						<button
							type="button"
							onClick={copy}
							className="group border-specular tabular inline-flex items-center gap-2 rounded-full bg-card px-4 py-2.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
							data-testid="hero-cli"
						>
							<span className="select-none" style={{ color: "var(--origami-accent-ink)" }}>
								$
							</span>
							{CLI}
							<span className="ml-1 text-[10px] tracking-wider uppercase">{copied ? "copied" : "copy"}</span>
						</button>
					</div>
				</div>

				{/* live theme switcher — retokens the hero surface instantly */}
				<div className="grid gap-3">
					<span className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
						Signature shader theme
					</span>
					<div className="flex flex-wrap gap-2" data-testid="hero-theme-switcher">
						{(Object.keys(PRESET_META) as PresetId[]).map((id) => (
							<button
								key={id}
								type="button"
								onClick={() => setPreset(id)}
								data-active={preset === id || undefined}
								className="ghost-pill inline-flex items-center gap-2 border border-border data-[active=true]:border-[color-mix(in_oklab,var(--origami-accent)_50%,var(--border))]"
							>
								<span
									aria-hidden="true"
									className="inline-block h-3.5 w-3.5 rounded-full border border-border"
									style={{ background: PRESET_META[id].swatch }}
								/>
								{PRESET_META[id].label}
							</button>
						))}
					</div>
				</div>
			</div>
		</section>
	)
}
