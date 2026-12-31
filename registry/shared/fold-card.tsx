/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { domAnimation, LazyMotion, m } from "motion/react"
/**
 * <FoldCard> — paper-fold card with pointer-tracking specular spotlight.
 *
 * motion/react LazyMotion (domAnimation) drives the 3D fold of two halves
 * toward the pointer; a radial specular sweeps with the cursor. Bone surface
 * on obsidian, 1px specular border, focus-visible parity with hover.
 * prefers-reduced-motion → opacity fade only.
 */
import { useCallback, useRef, useState } from "react"

export interface FoldCardProps {
	title: string
	body: string
	eyebrow?: string
	/** max fold angle in degrees */
	foldDepth?: number
	href?: string
	className?: string
	style?: React.CSSProperties
	"data-testid"?: string
}

export function FoldCard({ title, body, eyebrow, foldDepth = 30, href, className, style, ...rest }: FoldCardProps) {
	const ref = useRef<HTMLDivElement | null>(null)
	const [pos, setPos] = useState({ x: 50, y: 50 })
	const [hover, setHover] = useState(false)

	const onMove = useCallback((e: React.PointerEvent) => {
		const el = ref.current
		if (!el) return
		const rect = el.getBoundingClientRect()
		setPos({
			x: ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100,
			y: ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100,
		})
	}, [])

	const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
	const tilt = reduced ? 0 : hover ? foldDepth : 0
	const foldShift = reduced ? 0 : hover ? 6 : 0

	const inner = (
		<div
			ref={ref}
			onPointerMove={onMove}
			onPointerEnter={() => setHover(true)}
			onPointerLeave={() => setHover(false)}
			className={className}
			style={{
				position: "relative",
				overflow: "hidden",
				borderRadius: 16,
				border: "1px solid var(--border, rgba(255,255,255,0.08))",
				background: "var(--card, #0B0D13)",
				color: "var(--foreground, #FAFAFA)",
				padding: 22,
				minHeight: 180,
				cursor: href ? "pointer" : "default",
				...style,
			}}
			data-testid={rest["data-testid"] ?? "origami-fold-card"}
			{...Object.fromEntries(Object.entries(rest).filter(([k]) => k !== "data-testid"))}
		>
			{/* specular spotlight */}
			<div
				aria-hidden="true"
				style={{
					position: "absolute",
					inset: 0,
					pointerEvents: "none",
					background: `radial-gradient(420px circle at ${pos.x}% ${pos.y}%, color-mix(in oklab, var(--origami-accent, #818CF8) 22%, transparent), transparent 70%)`,
					opacity: hover ? 1 : 0.35,
					transition: "opacity 240ms ease",
				}}
			/>
			<LazyMotion features={domAnimation} strict>
				<m.div
					style={{ position: "relative", display: "grid", gap: 10, perspective: 900 }}
					initial={false}
					animate={{ opacity: 1 }}
					transition={{ duration: 0.2 }}
				>
					<m.div
						aria-hidden="true"
						style={{
							height: 2,
							width: "42%",
							transformOrigin: "top center",
							background: "linear-gradient(90deg, var(--origami-accent, #818CF8), transparent)",
							transform: `rotateX(${tilt}deg) translateY(${foldShift}px)`,
							transition: reduced ? "none" : "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
						}}
					/>
					{eyebrow ? (
						<span
							style={{
								fontSize: 11,
								letterSpacing: "0.14em",
								textTransform: "uppercase",
								color: "var(--muted-foreground, #8E95A5)",
							}}
						>
							{eyebrow}
						</span>
					) : null}
					<m.h3
						style={{
							margin: 0,
							fontSize: 19,
							lineHeight: 1.25,
							fontWeight: 600,
							transform: `rotateX(${tilt * 0.4}deg)`,
							transformStyle: "preserve-3d",
							transition: reduced ? "none" : "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
						}}
					>
						{title}
					</m.h3>
					<p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--muted-foreground, #8E95A5)" }}>{body}</p>
				</m.div>
			</LazyMotion>
		</div>
	)

	return href ? (
		<a
			href={href}
			style={{ textDecoration: "none", color: "inherit", display: "block", borderRadius: 16 }}
			data-origami-fold-link
		>
			{inner}
		</a>
	) : (
		inner
	)
}
