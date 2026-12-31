/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { ShaderStage } from "@/components/shader-stage"

export default function ShaderStageDemo() {
	return (
		<div style={{ padding: 24, display: "grid", gap: 14 }}>
			<ShaderStage
				stageKey="demo-stage"
				style={{
					height: 220,
					borderRadius: 16,
					overflow: "hidden",
					border: "1px solid var(--border, rgba(255,255,255,0.08))",
				}}
				data-testid="demo-shader-stage"
			>
				{({ active }) => (
					<div
						style={{
							position: "absolute",
							inset: 0,
							display: "grid",
							placeItems: "center",
							fontFamily: "var(--font-mono, monospace)",
							fontSize: 13,
							color: "var(--muted-foreground, #8E95A5)",
							background: active
								? "color-mix(in oklab, var(--origami-accent, #818CF8) 16%, var(--card, #0B0D13))"
								: "var(--card, #0B0D13)",
						}}
					>
						{active
							? "LIVE — this stage holds a webgl slot"
							: "POSTER — slot released (scrolled away / reduced motion)"}
					</div>
				)}
			</ShaderStage>
			<p
				style={{
					margin: 0,
					fontSize: 12,
					color: "var(--muted-foreground, #8E95A5)",
					fontFamily: "var(--font-mono, monospace)",
				}}
			>
				pool ≤ 6 desktop / 3 mobile · io rootmargin 250px · hard dispose() on exit · fifo queue
			</p>
		</div>
	)
}
