/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import type { ReactNode } from "react"
/**
 * <ShaderStage> — the WebGL budget wrapper (Spike 2 production pattern).
 *
 * Chromium caps live WebGL contexts at 16 and silently evicts the oldest
 * (permanent black canvas). This component therefore pools live shader mounts:
 *  - MAX_ACTIVE 6 desktop / 3 coarse-pointer mobile
 *  - IntersectionObserver rootMargin 250px — mount on approach, HARD unmount
 *    (shader dispose()) on exit
 *  - FIFO grant queue with stale-grant self-release
 *  - per-canvas `webglcontextlost` classification: expected (our dispose) vs
 *    unexpected (browser eviction) → poster + one-shot remount when in view
 *  - prefers-reduced-motion → poster always (live matchMedia)
 *
 * Children receive ({ active }) and render the real shader only when active.
 */
import { useCallback, useEffect, useRef, useState } from "react"

export const MAX_ACTIVE_DESKTOP = 6
export const MAX_ACTIVE_MOBILE = 3

interface PoolState {
	active: number
	max: number
	held: Set<string>
	queue: Array<{ key: string; onGrant: (granted: boolean) => void }>
}

declare global {
	interface Window {
		__origamiShaderPool?: PoolState
	}
}

function maxForDevice(): number {
	if (typeof window === "undefined") return MAX_ACTIVE_DESKTOP
	return window.matchMedia("(pointer: coarse)").matches ? MAX_ACTIVE_MOBILE : MAX_ACTIVE_DESKTOP
}

// ---------- token color resolution ----------
// Theme tokens are authored in oklch(); getComputedStyle hands back computed
// functional strings like "lab(11.27% 0.3 1.9)". Third-party shader wrappers
// (and hand-rolled hex parsers) only understand hex — the browser does the
// conversion natively when a color is painted into a 1×1 canvas.

let colorProbe: CanvasRenderingContext2D | null | undefined

function probeCtx(): CanvasRenderingContext2D | null {
	if (colorProbe === undefined) {
		const c = document.createElement("canvas")
		c.width = 1
		c.height = 1
		colorProbe = c.getContext("2d", { willReadFrequently: true })
	}
	return colorProbe
}

/**
 * Resolve ANY computed CSS color (hex, rgb(), lab(), oklch(), …) to #rrggbb
 * by letting the browser rasterize one pixel and reading it back. Client-side
 * only (calls into canvas); returns `fallback` for unparseable input.
 */
export function cssColorToHex(color: string, fallback = "#000000"): string {
	const s = color.trim()
	if (!s) return fallback
	if (/^#[0-9a-fA-F]{6}$/.test(s)) return s
	if (/^#[0-9a-fA-F]{3}$/.test(s)) return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`
	const ctx = probeCtx()
	if (!ctx) return fallback
	// sentinel: a failed assignment leaves fillStyle unchanged
	ctx.fillStyle = "rgba(255, 0, 177, 0.00392156862745098)"
	ctx.fillStyle = s
	if (ctx.fillStyle === "rgba(255, 0, 177, 0.00392156862745098)") return fallback
	ctx.clearRect(0, 0, 1, 1)
	ctx.fillStyle = s
	ctx.fillRect(0, 0, 1, 1)
	const d = ctx.getImageData(0, 0, 1, 1).data
	return `#${[d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, "0")).join("")}`
}

function getPool(): PoolState {
	if (typeof window === "undefined") return { active: 0, max: MAX_ACTIVE_DESKTOP, held: new Set(), queue: [] }
	const w = window
	if (!w.__origamiShaderPool) {
		w.__origamiShaderPool = { active: 0, max: maxForDevice(), held: new Set(), queue: [] }
	}
	return w.__origamiShaderPool
}

function tryAcquire(key: string, onGrant: (granted: boolean) => void): boolean {
	const pool = getPool()
	if (pool.held.has(key)) return true
	if (pool.active < pool.max) {
		pool.held.add(key)
		pool.active++
		return true
	}
	pool.queue.push({ key, onGrant })
	return false
}

function release(key: string): void {
	const pool = getPool()
	if (pool.held.delete(key)) pool.active--
	const qi = pool.queue.findIndex((q) => q.key === key)
	if (qi >= 0) pool.queue.splice(qi, 1)
	while (pool.active < pool.max && pool.queue.length > 0) {
		const next = pool.queue.shift()
		if (!next) break
		pool.held.add(next.key)
		pool.active++
		try {
			next.onGrant(true)
		} catch {
			// defensive: stale grant callbacks must never break the pool
		}
	}
}

const reducedListeners = new Set<() => void>()
if (typeof window !== "undefined") {
	window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", () => {
		for (const fn of reducedListeners) fn()
	})
}

function isReducedMotion(): boolean {
	if (typeof window === "undefined") return false
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export interface ShaderStageRenderState {
	/** true = live WebGL mount is allowed right now */
	active: boolean
}

export interface ShaderStageProps {
	/** unique key per mounted stage (defaults to an auto id) */
	stageKey?: string
	className?: string
	style?: React.CSSProperties
	/** poster rendered when inactive; children receive the live state */
	children: (state: ShaderStageRenderState) => ReactNode
	"data-testid"?: string
}

let autoId = 0

export function ShaderStage({ stageKey, className, style, children, ...rest }: ShaderStageProps) {
	const [key] = useState(() => stageKey ?? `stage-${++autoId}`)
	const [active, setActive] = useState(false)
	const containerRef = useRef<HTMLDivElement | null>(null)
	const inViewRef = useRef(false)
	const expectedReleaseRef = useRef(false)

	const grantCb = useCallback(
		(granted: boolean) => {
			if (!granted) return
			if (!inViewRef.current || isReducedMotion()) {
				release(key)
				return
			}
			setActive(true)
		},
		[key],
	)

	const requestSlot = useCallback(() => {
		if (isReducedMotion()) return
		const ok = tryAcquire(key, grantCb)
		if (ok) setActive(true)
	}, [key, grantCb])

	const releaseSlot = useCallback(() => {
		const pool = getPool()
		if (pool.held.has(key)) expectedReleaseRef.current = true
		release(key)
		setActive(false)
	}, [key])

	const _handleContextLost = useCallback(() => {
		const expected = expectedReleaseRef.current
		expectedReleaseRef.current = false
		release(key)
		setActive(false)
		if (!expected && inViewRef.current && !isReducedMotion()) {
			window.setTimeout(() => {
				if (inViewRef.current && !isReducedMotion()) {
					const ok = tryAcquire(key, grantCb)
					if (ok) setActive(true)
				}
			}, 150)
		}
	}, [key, grantCb])

	useEffect(() => {
		const el = containerRef.current
		if (!el) return
		const io = new IntersectionObserver(
			(entries) => {
				const entry = entries[0]
				inViewRef.current = entry.isIntersecting
				if (entry.isIntersecting) requestSlot()
				else releaseSlot()
			},
			{ rootMargin: "250px" },
		)
		io.observe(el)
		return () => {
			io.disconnect()
			releaseSlot()
		}
	}, [requestSlot, releaseSlot])

	useEffect(() => {
		const onChange = () => {
			if (isReducedMotion()) releaseSlot()
		}
		reducedListeners.add(onChange)
		return () => {
			reducedListeners.delete(onChange)
		}
	}, [releaseSlot])

	return (
		<div
			ref={containerRef}
			className={className}
			style={{ position: "relative", ...style }}
			data-origami-stage={key}
			{...rest}
		>
			{children({ active })}
		</div>
	)
}

/** Standard poster shell used by every Origami shader item when off-budget. */
export function ShaderPoster({
	label,
	className,
	style,
}: {
	label: string
	className?: string
	style?: React.CSSProperties
}) {
	return (
		<div
			data-poster
			aria-hidden="true"
			className={className}
			style={{
				position: "absolute",
				inset: 0,
				display: "flex",
				alignItems: "flex-end",
				padding: "12px 14px",
				fontSize: 12,
				fontFamily: "var(--font-mono, monospace)",
				color: "var(--muted-foreground, #8E95A5)",
				background:
					"linear-gradient(135deg, color-mix(in oklab, var(--card, #0B0D13) 92%, transparent), var(--card, #0B0D13))",
				letterSpacing: "0.02em",
				...style,
			}}
		>
			{label}
		</div>
	)
}
