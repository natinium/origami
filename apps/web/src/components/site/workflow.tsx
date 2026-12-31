"use client"

import { useEffect, useRef, useState } from "react"
import { PaperAurora } from "@/components/paper-aurora"
import { RibbedGlass } from "@/components/ribbed-glass"

/* Sticky 3-step scroll workflow with live uniform sliders */
export function Workflow() {
	const [ribCount, setRibCount] = useState(24)
	const [refract, setRefract] = useState(0.6)

	return (
		<section className="border-b border-border" data-testid="workflow">
			<div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-24 md:grid-cols-[1fr_1.2fr]">
				<div className="grid gap-10">
					<Step
						n="01"
						title="Select a surface"
						body="Pick a fold, shader or primitive from the docs catalog. Every item is a real shadcn registry entry with inlined source."
					/>
					<Step
						n="02"
						title="Tune optical uniforms"
						body="Slide the live uniforms — ribCount, refract, speed — and watch the rendered JSX update. Copy the tuned props straight out."
					/>
					<Step
						n="03"
						title="Ship clean TSX"
						body="One command installs typed, token-aware source files. No wrappers, no lock-in, no proprietary runtime."
					/>
				</div>
				<div className="border-specular sticky top-24 grid gap-4 self-start rounded-2xl bg-card p-6">
					<p className="font-mono text-xs tracking-[0.16em] text-muted-foreground uppercase">live uniforms</p>
					<Slider
						label="ribCount"
						value={ribCount}
						min={8}
						max={48}
						step={1}
						onChange={setRibCount}
						testid="slider-ribcount"
					/>
					<Slider
						label="refract"
						value={refract}
						min={0}
						max={1}
						step={0.05}
						onChange={setRefract}
						testid="slider-refract"
					/>
					<div className="overflow-hidden rounded-xl border border-border" style={{ height: 220 }}>
						<RibbedGlass ribCount={ribCount} refract={refract} data-testid="workflow-ribbed" />
					</div>
					<code
						className="tabular rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs"
						data-testid="workflow-snippet"
					>
						{`<RibbedGlass ribCount={${ribCount}} refract={${refract.toFixed(2)}} />`}
					</code>
				</div>
			</div>
			<div className="mx-auto w-full max-w-6xl px-5 pb-20">
				<div className="border-specular overflow-hidden rounded-2xl" style={{ height: 300 }}>
					<PaperAurora speed={0.9} data-testid="workflow-aurora" />
				</div>
			</div>
		</section>
	)
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
	return (
		<div
			className="grid gap-2 border-l-2 border-border pl-5"
			style={{ borderLeftColor: "color-mix(in oklab, var(--origami-accent) 40%, var(--border))" }}
		>
			<span className="tabular font-mono text-xs" style={{ color: "var(--origami-accent-ink)" }}>
				{n}
			</span>
			<h3 className="text-lg font-semibold tracking-tight">{title}</h3>
			<p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
		</div>
	)
}

function Slider({
	label,
	value,
	min,
	max,
	step,
	onChange,
	testid,
}: {
	label: string
	value: number
	min: number
	max: number
	step: number
	onChange: (v: number) => void
	testid: string
}) {
	return (
		<label className="grid gap-1.5">
			<span className="flex items-center justify-between font-mono text-xs text-muted-foreground">
				<span>{label}</span>
				<span className="tabular">{value}</span>
			</span>
			<input
				type="range"
				min={min}
				max={max}
				step={step}
				value={value}
				onChange={(e) => onChange(Number(e.target.value))}
				data-testid={testid}
				className="h-1.5 cursor-pointer appearance-none rounded-full bg-accent accent-[var(--origami-accent)]"
				style={{ accentColor: "var(--origami-accent)" }}
			/>
		</label>
	)
}

/* Scroll-scrubbed split compare showreel */
export function Showreel() {
	const wrapRef = useRef<HTMLDivElement | null>(null)
	const [t, setT] = useState(0)

	useEffect(() => {
		const onScroll = () => {
			const el = wrapRef.current
			if (!el) return
			const rect = el.getBoundingClientRect()
			const view = window.innerHeight
			setT(Math.min(1, Math.max(0, (view - rect.top) / (view * 0.9))))
		}
		onScroll()
		window.addEventListener("scroll", onScroll, { passive: true })
		return () => window.removeEventListener("scroll", onScroll)
	}, [])

	return (
		<section className="border-b border-border" data-testid="showreel">
			<div ref={wrapRef} className="mx-auto w-full max-w-6xl px-5 py-24">
				<div className="border-specular relative overflow-hidden rounded-2xl" style={{ height: 340 }}>
					<div className="absolute inset-0 grid place-items-center bg-card">
						<span className="font-mono text-sm text-muted-foreground">PAPER — light mode · static grain</span>
						<div className="absolute inset-0" style={{ background: "oklch(0.965 0.008 95)" }} />
					</div>
					<div
						className="absolute inset-0 grid place-items-center"
						style={{
							clipPath: `inset(0 0 0 ${t * 100}%)`,
							background: "var(--background)",
							transition: "clip-path 80ms linear",
						}}
						data-testid="showreel-dark"
					>
						<span className="font-mono text-sm" style={{ color: "var(--muted-foreground)" }}>
							OBSIDIAN — dark mode · specular borders
						</span>
						<div
							aria-hidden="true"
							className="absolute inset-0"
							style={{
								background: "linear-gradient(120deg, transparent 40%, rgba(129,140,248,0.16) 60%, transparent 80%)",
							}}
						/>
					</div>
					<div
						className="pointer-events-none absolute inset-y-0"
						style={{ left: `${t * 100}%`, width: 2, background: "var(--origami-accent)" }}
					/>
				</div>
				<p className="mt-3 text-center font-mono text-xs text-muted-foreground">
					scroll-scrubbed split compare — obsidian ⇄ paper
				</p>
			</div>
		</section>
	)
}
