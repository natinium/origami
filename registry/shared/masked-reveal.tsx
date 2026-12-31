/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * <MaskedReveal> — crisp line-by-line headline entrance (100% motion/react).
 *
 * Each line rises from behind an overflow-hidden mask with an exponential
 * ease-out ([0.16, 1, 0.3, 1]) — the baseline reveal clients mean when they
 * say "editorial". Optional blur-in. prefers-reduced-motion renders instantly
 * (no masks, no transforms). Re-run anytime by bumping `replayKey`.
 * LazyMotion + domAnimation keeps the bundle thin; no GSAP anywhere.
 */
import { domAnimation, LazyMotion, m } from "motion/react"
import type { Key } from "react"
import { useEffect, useState } from "react"

export interface MaskedRevealProps {
	/** one entry per visual line (strings or nodes) */
	lines: React.ReactNode[]
	/** stagger between lines in seconds (default 0.09) */
	stagger?: number
	/** per-line rise duration in seconds (default 0.72) */
	duration?: number
	/** also blur the line in from 8px */
	blurIn?: boolean
	/** start when scrolled into view instead of on mount */
	whileInView?: boolean
	/** change this value to replay the entrance */
	replayKey?: Key
	/** renders an h1/h2/… tag (default "h2") */
	as?: "h1" | "h2" | "h3" | "p" | "div" | "span"
	className?: string
	style?: React.CSSProperties
	"data-testid"?: string
}

const EASE = [0.16, 1, 0.3, 1] as const

export function MaskedReveal({
	lines,
	stagger = 0.09,
	duration = 0.72,
	blurIn = false,
	whileInView = false,
	replayKey,
	as = "h2",
	className,
	style,
	...rest
}: MaskedRevealProps) {
	const [reduced, setReduced] = useState(false)
	useEffect(() => {
		const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
		const update = () => setReduced(mq.matches)
		update()
		mq.addEventListener("change", update)
		return () => mq.removeEventListener("change", update)
	}, [])

	const Tag = as
	const startStyle = {
		y: "110%",
		opacity: 0,
		filter: blurIn ? "blur(8px)" : "blur(0px)",
	}
	const keyProp = replayKey !== undefined ? replayKey : undefined

	if (reduced) {
		// instant, static render — no masks, no animation context needed
		return (
			<Tag
				className={className}
				style={{ margin: 0, ...style }}
				data-testid={rest["data-testid"] ?? "origami-masked-reveal"}
			>
				{lines.map((line, i) => (
					<span key={i} style={{ display: "block" }}>
						{line}
					</span>
				))}
			</Tag>
		)
	}

	return (
		<Tag
			className={className}
			style={{ margin: 0, ...style }}
			data-testid={rest["data-testid"] ?? "origami-masked-reveal"}
		>
			<LazyMotion features={domAnimation} strict>
				{lines.map((line, i) => {
					const motionProps = whileInView
						? {
								initial: startStyle,
								whileInView: { y: "0%", opacity: 1, filter: "blur(0px)" },
								viewport: { once: true, margin: "-10% 0px" },
							}
						: {
								initial: startStyle,
								animate: { y: "0%", opacity: 1, filter: "blur(0px)" },
							}
					return (
						<span key={i} style={{ display: "block", overflow: "hidden", paddingBottom: "0.08em" }}>
							<m.span
								key={keyProp}
								style={{
									display: "block",
									willChange: "transform, filter, opacity",
								}}
								transition={{
									duration,
									delay: i * stagger,
									ease: [...EASE],
								}}
								{...motionProps}
							>
								{line}
							</m.span>
						</span>
					)
				})}
			</LazyMotion>
		</Tag>
	)
}
