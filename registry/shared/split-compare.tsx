/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * <SplitCompare> — accessible before/after comparison frame.
 *
 * Pointer-draggable AND fully keyboard operable: the divider is a
 * role="slider" handle (tabIndex 0, aria-valuenow, aria-valuetext) moved with
 * Left/Right arrows in 2% steps, Home/End to the extremes. Works for shader
 * before/after, UI states, or dark/light themes — both panes are arbitrary
 * React subtrees stacked full-bleed. Focus ring follows the origami accent.
 */
import { useCallback, useId, useRef, useState } from "react"

export interface SplitCompareProps {
	/** first (under/„before") pane content */
	before: React.ReactNode
	/** second (over/„after") pane content */
	after: React.ReactNode
	/** initial split percent 0–100 (default 50) */
	initialPercent?: number
	/** labels announced to assistive tech (and shown as small caps captions) */
	beforeLabel?: string
	afterLabel?: string
	/** keyboard step in percent (default 2) */
	step?: number
	className?: string
	style?: React.CSSProperties
	"data-testid"?: string
}

const clamp = (v: number, min = 0, max = 100) => Math.min(max, Math.max(min, v))

export function SplitCompare({
	before,
	after,
	initialPercent = 50,
	beforeLabel = "Before",
	afterLabel = "After",
	step = 2,
	className,
	style,
	...rest
}: SplitCompareProps) {
	const ref = useRef<HTMLDivElement | null>(null)
	const dragging = useRef(false)
	const [percent, setPercent] = useState(clamp(initialPercent))
	const sliderId = useId()

	const fromClientX = useCallback((clientX: number) => {
		const el = ref.current
		if (!el) return
		const rect = el.getBoundingClientRect()
		const next = clamp(((clientX - rect.left) / Math.max(rect.width, 1)) * 100)
		setPercent(next)
	}, [])

	const onKeyDown = useCallback(
		(e: React.KeyboardEvent) => {
			switch (e.key) {
				case "ArrowLeft":
					setPercent((p) => clamp(p - step))
					e.preventDefault()
					break
				case "ArrowRight":
					setPercent((p) => clamp(p + step))
					e.preventDefault()
					break
				case "Home":
					setPercent(0)
					e.preventDefault()
					break
				case "End":
					setPercent(100)
					e.preventDefault()
					break
				default:
					break
			}
		},
		[step],
	)

	return (
		<div
			ref={ref}
			className={className}
			style={{
				position: "relative",
				overflow: "hidden",
				borderRadius: 16,
				border: "1px solid var(--border, rgba(255,255,255,0.08))",
				background: "var(--card, #0B0D13)",
				minHeight: 260,
				touchAction: "none",
				...style,
			}}
			onPointerDown={(e) => {
				dragging.current = true
				;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
				fromClientX(e.clientX)
			}}
			onPointerMove={(e) => {
				if (dragging.current) fromClientX(e.clientX)
			}}
			onPointerUp={() => {
				dragging.current = false
			}}
			onPointerCancel={() => {
				dragging.current = false
			}}
			data-testid={rest["data-testid"] ?? "origami-split-compare"}
		>
			{/* before pane (full) */}
			<div style={{ position: "absolute", inset: 0 }}>{before}</div>
			{/* after pane (clipped) */}
			<div
				style={{
					position: "absolute",
					inset: 0,
					clipPath: `inset(0 0 0 ${percent}%)`,
				}}
			>
				{after}
			</div>

			{/* captions */}
			<span
				style={{
					position: "absolute",
					top: 12,
					left: 12,
					fontSize: 10,
					letterSpacing: "0.14em",
					textTransform: "uppercase",
					fontWeight: 600,
					padding: "4px 8px",
					borderRadius: 999,
					border: "1px solid var(--border, rgba(255,255,255,0.08))",
					background: "color-mix(in oklab, var(--background, #06070A) 72%, transparent)",
					color: "var(--muted-foreground, #8E95A5)",
				}}
			>
				{beforeLabel}
			</span>
			<span
				style={{
					position: "absolute",
					top: 12,
					right: 12,
					fontSize: 10,
					letterSpacing: "0.14em",
					textTransform: "uppercase",
					fontWeight: 600,
					padding: "4px 8px",
					borderRadius: 999,
					border: "1px solid color-mix(in oklab, var(--origami-accent, #818CF8) 40%, var(--border, transparent))",
					background: "color-mix(in oklab, var(--background, #06070A) 72%, transparent)",
					color: "var(--origami-accent, #818CF8)",
				}}
			>
				{afterLabel}
			</span>

			{/* divider */}
			<div
				aria-hidden="true"
				style={{
					position: "absolute",
					top: 0,
					bottom: 0,
					left: `${percent}%`,
					width: 2,
					marginLeft: -1,
					background: "var(--origami-accent, #818CF8)",
					boxShadow: "0 0 14px color-mix(in oklab, var(--origami-accent, #818CF8) 55%, transparent)",
				}}
			/>

			{/* slider handle — the accessible control */}
			<div
				id={sliderId}
				role="slider"
				tabIndex={0}
				aria-label={`${beforeLabel} / ${afterLabel} comparison divider`}
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={Math.round(percent)}
				aria-valuetext={`${Math.round(percent)}% ${afterLabel.toLowerCase()}`}
				aria-orientation="horizontal"
				onKeyDown={onKeyDown}
				style={{
					position: "absolute",
					top: "50%",
					left: `${percent}%`,
					transform: "translate(-50%, -50%)",
					width: 40,
					height: 40,
					borderRadius: 999,
					display: "grid",
					placeItems: "center",
					cursor: "ew-resize",
					outline: "none",
					border: "1px solid color-mix(in oklab, var(--origami-accent, #818CF8) 55%, var(--border, transparent))",
					background: "color-mix(in oklab, var(--background, #06070A) 80%, transparent)",
					backdropFilter: "blur(4px)",
					fontSize: 14,
					color: "var(--foreground, #FAFAFA)",
					fontVariantNumeric: "tabular-nums",
				}}
				onFocus={(e) => {
					e.currentTarget.style.boxShadow =
						"0 0 0 3px color-mix(in oklab, var(--origami-accent, #818CF8) 35%, transparent)"
				}}
				onBlur={(e) => {
					e.currentTarget.style.boxShadow = "none"
				}}
				data-testid="origami-split-compare-handle"
			>
				↔
			</div>
		</div>
	)
}
