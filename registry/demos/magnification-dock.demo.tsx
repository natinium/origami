/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { useState } from "react"
import { MagnificationDock } from "@/components/magnification-dock"

export default function MagnificationDockDemo({
	magnification = 1.6,
	radius = 90,
}: {
	magnification?: number
	radius?: number
}) {
	const [last, setLast] = useState("—")
	return (
		<div style={{ display: "grid", gap: 16, minHeight: 260, alignContent: "center", justifyItems: "center" }}>
			<MagnificationDock
				magnification={magnification}
				radius={radius}
				onItemActivate={(id) => setLast(id)}
				data-testid="demo-magnification-dock"
				items={[
					{ id: "compose", label: "Compose", icon: "✎" },
					{ id: "library", label: "Library", icon: "▤", badge: 3 },
					{ id: "agents", label: "Agents", icon: "◈" },
					{ id: "settings", label: "Settings", icon: "⚙" },
				]}
			/>
			<span style={{ fontSize: 12, color: "var(--muted-foreground)" }}>
				last activated: {last} · hover to magnify · Tab + ← → + Enter for keyboard
			</span>
		</div>
	)
}
