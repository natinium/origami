"use client"

import { useEffect, useRef, useState } from "react"
import { BayerDither } from "@/components/bayer-dither"
import { FoldCard } from "@/components/fold-card"
import { HoldConfirm } from "@/components/hold-confirm"
import { RibbedGlass } from "@/components/ribbed-glass"

/* ---------- Scroll-drawn SVG chart ---------- */
function ScrollChart() {
	const ref = useRef<SVGSVGElement | null>(null)
	const [progress, setProgress] = useState(0)

	useEffect(() => {
		const onScroll = () => {
			const el = ref.current
			if (!el) return
			const rect = el.getBoundingClientRect()
			const view = window.innerHeight
			setProgress(Math.min(1, Math.max(0, (view * 0.85 - rect.top) / (view * 0.6))))
		}
		onScroll()
		window.addEventListener("scroll", onScroll, { passive: true })
		return () => window.removeEventListener("scroll", onScroll)
	}, [])

	const path = "M0 120 C 60 118, 90 60, 150 64 S 250 130, 310 96 S 420 20, 500 40"
	const len = 520

	return (
		<svg ref={ref} viewBox="0 0 520 150" className="h-full w-full" aria-label="Adoption curve" role="img">
			<path d={path} fill="none" stroke="var(--border)" strokeWidth="2" />
			<path
				d={path}
				fill="none"
				stroke="var(--origami-accent)"
				strokeWidth="2.5"
				strokeDasharray={len}
				strokeDashoffset={len * (1 - progress)}
				data-testid="scroll-chart-progress"
			/>
			{progress > 0.98 ? (
				<circle cx="500" cy="40" r="4.5" fill="var(--origami-accent)">
					<title>shipped</title>
				</circle>
			) : null}
		</svg>
	)
}

/* ---------- Conic border-beam ---------- */
function BorderBeam() {
	return (
		<div className="border-specular relative overflow-hidden rounded-xl p-px">
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0"
				style={{
					background:
						"conic-gradient(from var(--beam-angle, 0deg), transparent 0 78%, var(--origami-accent) 90%, transparent 100%)",
					animation: "beam-spin 5s linear infinite",
				}}
			/>
			<div className="relative rounded-[calc(0.75rem-1px)] bg-card p-5" style={{ margin: 1 }}>
				<p className="font-mono text-xs text-muted-foreground">registry:component — token-aware beam</p>
				<p className="mt-2 text-sm leading-relaxed">
					<span className="font-semibold">Hold to confirm</span> ships as an accessible press-and-hold primitive with
					pointer + keyboard parity.
				</p>
				<div className="mt-4">
					<HoldConfirm
						duration={1400}
						label="Hold to confirm"
						confirmLabel="Confirmed"
						data-testid="bento-hold-confirm"
					/>
				</div>
			</div>
			<style>{`@keyframes beam-spin { to { --beam-angle: 360deg; } }
@property --beam-angle { syntax: "<angle>"; initial-value: 0deg; inherits: false; }`}</style>
		</div>
	)
}

/* ---------- Magnification dock ---------- */
function Dock() {
	const [hover, setHover] = useState<number | null>(null)
	const icons = ["◆", "▲", "●", "■", "✦", "◇"]
	return (
		<div
			className="border-specular flex h-full flex-col items-center justify-center gap-6 rounded-xl bg-card p-5"
			data-testid="dock"
		>
			<div className="flex items-end gap-2" onPointerLeave={() => setHover(null)}>
				{icons.map((icon, i) => (
					<span
						key={icon + i}
						onPointerEnter={() => setHover(i)}
						aria-hidden="true"
						className="inline-flex items-center justify-center rounded-xl border border-border text-muted-foreground transition-all duration-150 select-none"
						style={{
							width: 40 + (hover === i ? 18 : hover !== null && Math.abs(hover - i) === 1 ? 9 : 0),
							height: 40 + (hover === i ? 18 : hover !== null && Math.abs(hover - i) === 1 ? 9 : 0),
							fontSize: 15,
							color: hover === i ? "var(--origami-accent)" : undefined,
						}}
					/>
				))}
			</div>
			<p className="font-mono text-xs text-muted-foreground">magnification dock — pointer distance spring</p>
		</div>
	)
}

/* ---------- Date matrix ---------- */
function DateMatrix() {
	const today = new Date()
	const cells = Array.from({ length: 28 }, (_, i) => {
		const d = new Date(today.getFullYear(), today.getMonth(), i + 1)
		return { day: i + 1, weekend: d.getDay() === 0 || d.getDay() === 6, today: d.getDate() === today.getDate() }
	})
	return (
		<div className="border-specular grid h-full content-center gap-3 rounded-xl bg-card p-5">
			<div className="grid grid-cols-7 gap-1.5" data-testid="date-matrix">
				{cells.map((c) => (
					<span
						key={c.day}
						className="tabular inline-flex aspect-square items-center justify-center rounded-md border font-mono text-[10px]"
						style={{
							borderColor: c.today ? "var(--origami-accent)" : "var(--border)",
							color: c.today ? "var(--origami-accent)" : c.weekend ? "var(--muted-foreground)" : "inherit",
							background: c.today ? "color-mix(in oklab, var(--origami-accent) 14%, transparent)" : undefined,
						}}
					>
						{c.day}
					</span>
				))}
			</div>
			<p className="font-mono text-xs text-muted-foreground">date matrix — hairline weekends, accent today</p>
		</div>
	)
}

/* ---------- Bento composition ---------- */
export function Bento() {
	return (
		<section className="border-b border-border" data-testid="bento">
			<div className="mx-auto grid w-full max-w-6xl gap-4 px-5 py-20 md:grid-cols-3">
				<div className="border-specular rounded-xl bg-card p-5 md:col-span-2 md:row-span-2">
					<FoldCard
						eyebrow="bento · fold-card"
						title="Every surface reads the theme engine"
						body="Cards fold toward the pointer with a specular sweep. Install @origami/fold-card and this exact card ships into your codebase — MIT, zero strings."
						foldDepth={24}
						data-testid="bento-fold-card"
					/>
					<div className="mt-4 h-36">
						<ScrollChart />
					</div>
					<p className="mt-1 font-mono text-xs text-muted-foreground">scroll-drawn svg — stroke-dashoffset scrubbed</p>
				</div>
				<BorderBeam />
				<Dock />
				<div className="border-specular overflow-hidden rounded-xl md:col-span-2" style={{ height: 190 }}>
					<RibbedGlass ribCount={28} refract={0.7} />
				</div>
				<DateMatrix />
				<div className="border-specular overflow-hidden rounded-xl" style={{ height: 190 }}>
					<BayerDither scale={5} speed={1.1} />
				</div>
			</div>
		</section>
	)
}
