/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { PaperAurora } from "@/components/paper-aurora"

export default function PaperAuroraDemo({ speed = 1 }: { speed?: number }) {
	return (
		<div style={{ padding: 24 }}>
			<div style={{ height: 280 }}>
				<PaperAurora speed={speed} data-testid="demo-paper-aurora" />
			</div>
			<p
				style={{
					margin: "12px 4px 0",
					fontSize: 12,
					color: "var(--muted-foreground, #8E95A5)",
					fontFamily: "var(--font-mono, monospace)",
				}}
			>
				meshgradient · mounted only while the stage holds a webgl slot · css poster otherwise
			</p>
		</div>
	)
}
