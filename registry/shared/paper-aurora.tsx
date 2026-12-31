/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * <PaperAurora> — @paper-design/shaders-react MeshGradient inside <ShaderStage>.
 *
 * The live WebGL context exists only while the stage is in view AND holds a
 * pool slot (≤6 desktop / 3 mobile, hard dispose() on exit, FIFO queue).
 * Off-budget / reduced-motion renders the CSS poster. speed=0 freezes the
 * shader's rAF loop (Paper Shaders verified behavior).
 */
import { MeshGradient } from "@paper-design/shaders-react"
import { ShaderPoster, ShaderStage } from "./shader-stage"

export interface PaperAuroraProps {
	speed?: number
	colors?: string[]
	className?: string
	style?: React.CSSProperties
	"data-testid"?: string
}

const DEFAULT_COLORS = ["#818CF8", "#0B0D13", "#38BDF8", "#1E1B4B", "#FAFAFA"]

export function PaperAurora({ speed = 1, colors = DEFAULT_COLORS, className, style, ...rest }: PaperAuroraProps) {
	return (
		<ShaderStage
			className={className}
			style={{
				overflow: "hidden",
				borderRadius: 16,
				border: "1px solid var(--border, rgba(255,255,255,0.08))",
				...style,
			}}
			{...rest}
		>
			{({ active }) =>
				active ? (
					<MeshGradient
						colors={colors}
						speed={speed}
						style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
					/>
				) : (
					<>
						<div
							aria-hidden="true"
							style={{
								position: "absolute",
								inset: 0,
								background:
									"conic-gradient(from 210deg at 30% 40%, color-mix(in oklab, var(--origami-accent, #818CF8) 55%, var(--card, #0B0D13)), var(--card, #0B0D13) 45%, color-mix(in oklab, #38BDF8 35%, var(--card, #0B0D13)) 75%, var(--card, #0B0D13))",
								filter: "saturate(1.1)",
							}}
						/>
						<ShaderPoster label="aurora — webgl slot budgeted" />
					</>
				)
			}
		</ShaderStage>
	)
}
