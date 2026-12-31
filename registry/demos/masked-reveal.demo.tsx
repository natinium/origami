/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { useState } from "react"
import { MaskedReveal } from "@/components/masked-reveal"

export default function MaskedRevealDemo({ stagger = 0.09, blurIn = true }: { stagger?: number; blurIn?: boolean }) {
	const [replay, setReplay] = useState(0)
	return (
		<div style={{ display: "grid", gap: 18, minHeight: 260, alignContent: "center" }}>
			<MaskedReveal
				as="h2"
				stagger={stagger}
				blurIn={blurIn}
				replayKey={replay}
				style={{ fontSize: 34, lineHeight: 1.15, fontWeight: 650, letterSpacing: "-0.02em" }}
				data-testid="demo-masked-reveal"
				lines={["Design the baseline,", "let every line rise."]}
			/>
			<div>
				<button
					type="button"
					onClick={() => setReplay((n) => n + 1)}
					style={{
						border: "1px solid var(--border)",
						background: "transparent",
						color: "var(--foreground)",
						borderRadius: 999,
						padding: "8px 16px",
						fontSize: 13,
						fontWeight: 600,
						cursor: "pointer",
					}}
				>
					Replay entrance
				</button>
			</div>
		</div>
	)
}
