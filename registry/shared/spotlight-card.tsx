/**
 * Orgami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://orgami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * <SpotlightCard> — cursor-tracking radial surface + 1px specular border.
 *
 * Pointer position is published as --mx / --my CSS variables (percent), so the
 * spotlight can be re-themed from plain CSS: surface spotlight (accent wash)
 * and border spotlight (1px edge highlight via the border-box/background-box
 * layered-gradient trick). motion/react LazyMotion drives a subtle lift;
 * prefers-reduced-motion keeps the spotlight but removes the lift.
 * Works cleanly in Paper Light and Obsidian Dark (token-mixed colors only).
 */
import { domAnimation, LazyMotion, m } from "motion/react"
import { useCallback, useEffect, useRef, useState } from "react"

export interface SpotlightCardProps {
	children?: React.ReactNode
	/** spotlight radius in px (default 420) */
	radius?: number
	/** surface spotlight strength, 0–1 (default 0.22) */
	intensity?: number
	/** lift distance in px on hover (default 3; 0 forced under reduced motion) */
	lift?: number
	href?: string
	className?: string
	style?: React.CSSProperties
	"data-testid"?: string
}

export function SpotlightCard({
	children,
	radius = 420,
	intensity = 0.22,
	lift = 3,
	href,
	className,
	style,
	...rest
}: SpotlightCardProps) {
	const ref = useRef<HTMLDivElement | null>(null)
	const [pos, setPos] = useState({ x: 50, y: 50 })
	const [hover, setHover] = useState(false)
	const [reduced, setReduced] = useState(false)

	useEffect(() => {
		const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
		const update = () => setReduced(mq.matches)
		update()
		mq.addEventListener("change", update)
		return () => mq.removeEventListener("change", update)
	}, [])

	const onMove = useCallback((e: React.PointerEvent) => {
		const el = ref.current
		if (!el) return
		const rect = el.getBoundingClientRect()
		setPos({
			x: ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100,
			y: ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100,
		})
	}, [])

	const accent = "var(--orgami-accent, #818CF8)"

	const card = (
		<m.div
			ref={ref}
			onPointerMove={onMove}
			onPointerEnter={() => setHover(true)}
			onPointerLeave={() => setHover(false)}
			className={className}
			data-testid={rest["data-testid"] ?? "orgami-spotlight-card"}
			style={
				{
					position: "relative",
					borderRadius: 16,
					color: "var(--foreground, #FAFAFA)",
					"--mx": `${pos.x}%`,
					"--my": `${pos.y}%`,
					background:
						"linear-gradient(var(--card, #0B0D13), var(--card, #0B0D13)) padding-box," +
						`linear-gradient(${135 - pos.x * 0.6}deg, color-mix(in oklab, ${accent} ${hover ? 55 : 18}%, transparent), var(--border, rgba(255,255,255,0.08)) 45%, color-mix(in oklab, var(--orgami-accent-ring, #38BDF8) ${hover ? 40 : 12}%, transparent)) border-box`,
					border: "1px solid transparent",
					...style,
				} as React.CSSProperties
			}
			initial={false}
			animate={{ y: hover && !reduced ? -lift : 0, opacity: 1 }}
			transition={{ type: "spring", stiffness: 320, damping: 26, mass: 0.9 }}
		>
			{/* surface spotlight */}
			<div
				aria-hidden="true"
				style={{
					position: "absolute",
					inset: 0,
					borderRadius: 15,
					pointerEvents: "none",
					background: `radial-gradient(${radius}px circle at var(--mx) var(--my), color-mix(in oklab, ${accent} ${intensity * 100}%, transparent), transparent 70%)`,
					opacity: hover ? 1 : 0.3,
					transition: "opacity 260ms ease",
				}}
			/>
			<div style={{ position: "relative", padding: 20 }}>{children}</div>
		</m.div>
	)

	return href ? (
		<a href={href} style={{ textDecoration: "none", color: "inherit", display: "block" }} data-orgami-spotlight-link>
			{card}
		</a>
	) : (
		card
	)
}
