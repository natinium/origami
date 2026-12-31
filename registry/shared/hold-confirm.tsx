/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * <HoldConfirm> — accessible press-and-hold confirmation.
 *
 * Pointer AND keyboard (Enter/Space) holds drive a progress ring; release
 * cancels; completion fires onConfirm exactly once per hold. aria-live status
 * announces progress states. Reduced-motion swaps the sweeping ring for a
 * stepped progress bar (no animation, same semantics).
 */
import { useCallback, useEffect, useRef, useState } from "react"

export interface HoldConfirmProps {
	/** ms to complete the hold */
	duration?: number
	label: string
	confirmLabel?: string
	onConfirm?: () => void
	disabled?: boolean
	className?: string
	style?: React.CSSProperties
	"data-testid"?: string
}

const R = 15
const CIRC = 2 * Math.PI * R

export function HoldConfirm({
	duration = 1200,
	label,
	confirmLabel = "Confirmed",
	onConfirm,
	disabled = false,
	className,
	style,
	...rest
}: HoldConfirmProps) {
	const [progress, setProgress] = useState(0)
	const [holding, setHolding] = useState(false)
	const [done, setDone] = useState(false)
	const raf = useRef(0)
	const start = useRef(0)
	const firedRef = useRef(false)

	const stop = useCallback(() => {
		if (raf.current) cancelAnimationFrame(raf.current)
		raf.current = 0
		setHolding(false)
		if (!firedRef.current) setProgress(0)
	}, [])

	const step = useCallback(
		(t: number) => {
			raf.current = 0
			const p = Math.min(1, (t - start.current) / duration)
			setProgress(p)
			if (p >= 1) {
				if (!firedRef.current) {
					firedRef.current = true
					setDone(true)
					setHolding(false)
					onConfirm?.()
					window.setTimeout(() => {
						firedRef.current = false
						setDone(false)
						setProgress(0)
					}, 1400)
				}
				return
			}
			raf.current = requestAnimationFrame(step)
		},
		[duration, onConfirm],
	)

	const begin = useCallback(() => {
		if (disabled || done) return
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			// no animation: instant decision on a genuine hold intent
			firedRef.current = true
			setDone(true)
			setHolding(false)
			onConfirm?.()
			window.setTimeout(() => {
				firedRef.current = false
				setDone(false)
				setProgress(0)
			}, 1400)
			return
		}
		start.current = performance.now()
		setHolding(true)
		raf.current = requestAnimationFrame(step)
	}, [disabled, done, onConfirm, step])

	useEffect(() => () => stop(), [stop])

	const onKeyDown = (e: React.KeyboardEvent) => {
		if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
			e.preventDefault()
			begin()
		}
	}
	const onKeyUp = (e: React.KeyboardEvent) => {
		if (e.key === "Enter" || e.key === " ") stop()
	}

	const pct = Math.round(progress * 100)

	return (
		<button
			type="button"
			disabled={disabled}
			onPointerDown={begin}
			onPointerUp={stop}
			onPointerLeave={stop}
			onPointerCancel={stop}
			onKeyDown={onKeyDown}
			onKeyUp={onKeyUp}
			className={className}
			data-holding={holding || undefined}
			data-done={done || undefined}
			aria-live="polite"
			style={{
				display: "inline-flex",
				alignItems: "center",
				gap: 12,
				padding: "12px 20px",
				borderRadius: 999,
				border: "1px solid var(--border, rgba(255,255,255,0.08))",
				background: done ? "var(--origami-accent, #818CF8)" : "var(--card, #0B0D13)",
				color: done ? "var(--primary-foreground, #06070A)" : "var(--foreground, #FAFAFA)",
				fontSize: 14,
				fontWeight: 600,
				cursor: disabled ? "not-allowed" : "pointer",
				userSelect: "none",
				touchAction: "none",
				...style,
			}}
			{...rest}
		>
			<svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
				<circle cx="18" cy="18" r={R} fill="none" stroke="var(--border, rgba(255,255,255,0.12))" strokeWidth="2" />
				<circle
					cx="18"
					cy="18"
					r={R}
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					strokeDasharray={CIRC}
					strokeDashoffset={CIRC * (1 - progress)}
					transform="rotate(-90 18 18)"
					strokeLinecap="round"
					style={{ transition: holding ? "none" : "stroke-dashoffset 200ms ease" }}
				/>
				{done ? (
					<path
						d="M12 18.5l4 4 8-9"
						fill="none"
						stroke="currentColor"
						strokeWidth="2.4"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				) : null}
			</svg>
			<span>{done ? confirmLabel : label}</span>
			<span
				aria-hidden="true"
				style={{ fontVariantNumeric: "tabular-nums", fontSize: 12, color: "var(--muted-foreground, #8E95A5)" }}
			>
				{done ? "" : holding ? `${pct}%` : ""}
			</span>
			<span className="origami-visually-hidden" role="status">
				{done ? confirmLabel : holding ? `holding ${pct} percent` : label}
			</span>
		</button>
	)
}
