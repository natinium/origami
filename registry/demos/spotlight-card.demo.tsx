/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { SpotlightCard } from "@/components/spotlight-card"

export default function SpotlightCardDemo({ intensity = 0.22, radius = 420 }: { intensity?: number; radius?: number }) {
	return (
		<SpotlightCard intensity={intensity} radius={radius} data-testid="demo-spotlight-card">
			<div style={{ display: "grid", gap: 8 }}>
				<span
					style={{
						fontSize: 11,
						letterSpacing: "0.16em",
						textTransform: "uppercase",
						color: "var(--muted-foreground)",
					}}
				>
					--mx / --my driven
				</span>
				<strong style={{ fontSize: 20, fontWeight: 650 }}>Cursor-tracking specular card</strong>
				<span style={{ fontSize: 14, color: "var(--muted-foreground)" }}>
					Move the pointer across the card — a 1px specular border edge and a radial surface wash follow the cursor via
					two CSS variables.
				</span>
			</div>
		</SpotlightCard>
	)
}
