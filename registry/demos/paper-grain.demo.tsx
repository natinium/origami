/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { PaperGrain } from "@/components/paper-grain"

export default function PaperGrainDemo({ opacity = 0.35, scale = 180 }: { opacity?: number; scale?: number }) {
	return (
		<PaperGrain
			surface
			warmth="warm"
			opacity={opacity}
			scale={scale}
			style={{ minHeight: 300, borderRadius: 16 }}
			data-testid="demo-paper-grain"
		>
			<div style={{ position: "relative", display: "grid", gap: 8, padding: 28 }}>
				<span
					style={{
						fontSize: 11,
						letterSpacing: "0.16em",
						textTransform: "uppercase",
						color: "var(--muted-foreground)",
					}}
				>
					Baked grain · zero live filters
				</span>
				<strong style={{ fontSize: 20, fontWeight: 650 }}>Architectural surface, 0ms per frame</strong>
				<span style={{ fontSize: 14, color: "var(--muted-foreground)", maxWidth: 460 }}>
					The noise is rasterized once from a static SVG data-URI — no animated feTurbulence, no rAF, no layout cost.
				</span>
			</div>
		</PaperGrain>
	)
}
