/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { useState } from "react"
import { HoldConfirm } from "@/components/hold-confirm"

export default function HoldConfirmDemo({ duration = 1200 }: { duration?: number }) {
	const [lastResult, setLastResult] = useState<string>("—")
	return (
		<div style={{ display: "grid", placeItems: "center", gap: 16, minHeight: 280 }}>
			<HoldConfirm
				duration={duration}
				label="Hold to deploy"
				confirmLabel="Deployed"
				onConfirm={() => setLastResult(new Date().toISOString().slice(11, 19))}
				data-testid="demo-hold-confirm"
			/>
			<span
				style={{ fontSize: 12, color: "var(--muted-foreground, #8E95A5)", fontFamily: "var(--font-mono, monospace)" }}
			>
				last confirm: {lastResult} · keyboard: hold Enter or Space
			</span>
		</div>
	)
}
