/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { CounterRoll } from "@/components/counter-roll"

export default function CounterRollDemo({ value = 9862, decimals = 0 }: { value?: number; decimals?: number }) {
	return (
		<div style={{ display: "grid", gap: 10, minHeight: 240, alignContent: "center", justifyItems: "start" }}>
			<span
				style={{ fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--muted-foreground)" }}
			>
				builds shipped this quarter
			</span>
			<CounterRoll
				value={value}
				decimals={decimals}
				duration={1.6}
				style={{ fontSize: 56, fontWeight: 700, letterSpacing: "-0.03em" }}
				data-testid="demo-counter-roll"
			/>
			<span style={{ fontSize: 12, color: "var(--muted-foreground)" }}>
				tabular-nums — digits never jitter mid-roll
			</span>
		</div>
	)
}
