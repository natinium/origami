/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { PlatinumMesh } from "@/components/platinum-mesh"

export default function PlatinumMeshDemo({ speed = 0.9, scale = 0.8 }: { speed?: number; scale?: number }) {
	return (
		<div style={{ display: "grid", gap: 12 }}>
			<PlatinumMesh speed={speed} scale={scale} style={{ height: 320 }} data-testid="demo-platinum-mesh" />
			<span style={{ fontSize: 12, color: "var(--muted-foreground, #8E95A5)" }}>
				Voronoi liquid mesh — live only while this box is in view (ShaderStage pool); token-aware in Paper &amp;
				Obsidian.
			</span>
		</div>
	)
}
