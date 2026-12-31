/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { useState } from "react"
import { FoldTabs } from "@/components/fold-tabs"

export default function FoldTabsDemo({ indicator = true }: { indicator?: boolean }) {
	const [tab, setTab] = useState("overview")
	return (
		<div style={{ display: "grid", gap: 14, minHeight: 240, alignContent: "center" }}>
			<FoldTabs
				indicator={indicator}
				value={tab}
				onValueChange={setTab}
				data-testid="demo-fold-tabs"
				tabs={[
					{ id: "overview", label: "Overview" },
					{ id: "specs", label: "Specs", count: 12 },
					{ id: "pricing", label: "Pricing" },
				]}
			/>
			<p style={{ margin: 0, fontSize: 14, color: "var(--muted-foreground)" }}>
				Active: <strong style={{ fontVariantNumeric: "tabular-nums" }}>{tab}</strong> — the pill glides on a measured
				spring (no layout thrash), counts ride in tabular-nums.
			</p>
		</div>
	)
}
