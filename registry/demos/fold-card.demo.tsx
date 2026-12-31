/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { FoldCard } from "@/components/fold-card"

export default function FoldCardDemo({ foldDepth = 30 }: { foldDepth?: number }) {
	return (
		<div style={{ padding: "32px clamp(16px, 4vw, 40px)", maxWidth: 420 }}>
			<FoldCard
				eyebrow="Origami · Free"
				title="Paper remembers every fold"
				body="Hover to fold the card toward your pointer. The specular spotlight sweeps with the cursor; reduced-motion users get a calm fade instead."
				foldDepth={foldDepth}
				data-testid="demo-fold-card"
			/>
		</div>
	)
}
