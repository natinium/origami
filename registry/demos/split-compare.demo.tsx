/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { SplitCompare } from "@/components/split-compare"

export default function SplitCompareDemo({
	initialPercent = 50,
	step = 2,
}: {
	initialPercent?: number
	step?: number
}) {
	return (
		<SplitCompare
			initialPercent={initialPercent}
			step={step}
			beforeLabel="Draft"
			afterLabel="Shipped"
			data-testid="demo-split-compare"
			before={
				<div style={{ display: "grid", placeItems: "center", height: "100%", background: "var(--muted, #14161D)" }}>
					<span style={{ color: "var(--muted-foreground)", fontSize: 15 }}>pointer-drag me →</span>
				</div>
			}
			after={
				<div
					style={{
						display: "grid",
						placeItems: "center",
						height: "100%",
						background:
							"linear-gradient(135deg, color-mix(in oklab, var(--origami-accent) 24%, var(--card)), var(--card))",
					}}
				>
					<span style={{ color: "var(--foreground)", fontSize: 15, fontWeight: 600 }}>
						or focus the handle and use ← →
					</span>
				</div>
			}
		/>
	)
}
