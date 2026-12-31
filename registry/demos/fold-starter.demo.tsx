/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { FoldStarterPage } from "@/components/fold-starter"

export default function FoldStarterDemo() {
	return (
		<div
			style={{
				padding: 24,
				display: "grid",
				gap: 12,
			}}
		>
			<div
				style={{
					borderRadius: 16,
					overflow: "hidden",
					border: "1px solid var(--border, rgba(255,255,255,0.08))",
					transform: "scale(0.82)",
					transformOrigin: "top left",
					height: "min(1100px, 76vh)",
					width: "min(880px, 100%)",
				}}
			>
				<FoldStarterPage />
			</div>
			<p
				style={{
					margin: 0,
					fontSize: 12,
					color: "var(--muted-foreground, #8E95A5)",
					fontFamily: "var(--font-mono, monospace)",
				}}
			>
				class 3 landing page · full-width live preview at /preview/fold-starter
			</p>
		</div>
	)
}
