/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { RibbedGlass } from "@/components/ribbed-glass"

export default function RibbedGlassDemo({ ribCount = 24, refract = 0.6 }: { ribCount?: number; refract?: number }) {
	return (
		<div style={{ padding: 24 }}>
			<div
				style={{
					height: 280,
					borderRadius: 16,
					overflow: "hidden",
					border: "1px solid var(--border, rgba(255,255,255,0.08))",
				}}
			>
				<RibbedGlass ribCount={ribCount} refract={refract} data-testid="demo-ribbed-glass" />
			</div>
			<p
				style={{
					margin: "12px 4px 0",
					fontSize: 12,
					color: "var(--muted-foreground, #8E95A5)",
					fontFamily: "var(--font-mono, monospace)",
				}}
			>
				one shared 2d canvas loop · 30fps · zero webgl contexts · move the pointer
			</p>
		</div>
	)
}
