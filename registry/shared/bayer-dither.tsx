/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * <BayerDither> — 8x8 ordered-dither Canvas 2D panel.
 *
 * Quantizes a pointer-and-time-driven wave into crisp monochrome cells using
 * the classic 8x8 Bayer threshold matrix. IO-gated 30fps loop, static frame
 * under prefers-reduced-motion. Token-aware (--foreground / --background).
 */
import { useEffect, useRef } from "react"

export interface BayerDitherProps {
	/** cell size in css px */
	scale?: number
	/** wave tempo multiplier, 0 = frozen */
	speed?: number
	inverted?: boolean
	className?: string
	style?: React.CSSProperties
	"data-testid"?: string
}

const BAYER_8 = [
	[0, 32, 8, 40, 2, 34, 10, 42],
	[48, 16, 56, 24, 50, 18, 58, 26],
	[12, 44, 4, 36, 14, 46, 6, 38],
	[60, 28, 52, 20, 62, 30, 54, 22],
	[3, 35, 11, 43, 1, 33, 9, 41],
	[51, 19, 59, 27, 49, 17, 57, 25],
	[15, 47, 7, 39, 13, 45, 5, 37],
	[63, 31, 55, 23, 61, 29, 53, 21],
]

const pointer = { x: 0.5, y: 0.5 }
let bound = false
const registry = new Set<HTMLCanvasElement>()
let raf = 0
let lastTick = 0
const FRAME_MS = 1000 / 30

function ensureLoop() {
	if (raf || typeof document === "undefined") return
	if (!bound) {
		document.addEventListener(
			"pointermove",
			(e) => {
				pointer.x = e.clientX / Math.max(document.documentElement.clientWidth, 1)
				pointer.y = e.clientY / Math.max(document.documentElement.clientHeight, 1)
			},
			{ passive: true },
		)
		bound = true
	}
	const tick = (t: number) => {
		raf = 0
		if (t - lastTick < FRAME_MS) {
			raf = requestAnimationFrame(tick)
			return
		}
		lastTick = t
		let alive = false
		for (const canvas of registry) {
			const meta = (
				canvas as HTMLCanvasElement & {
					__bayerMeta?: { visible: boolean; scale: number; speed: number; inverted: boolean }
				}
			).__bayerMeta
			if (meta?.visible) {
				drawBayer(canvas, meta, t)
				alive = true
			}
		}
		if (alive) raf = requestAnimationFrame(tick)
	}
	raf = requestAnimationFrame(tick)
}

type BayerMeta = { visible: boolean; scale: number; speed: number; inverted: boolean }

function drawBayer(canvas: HTMLCanvasElement, meta: BayerMeta, t: number) {
	const dpr = Math.min(window.devicePixelRatio || 1, 2)
	const w = canvas.clientWidth
	const h = canvas.clientHeight
	if (!w || !h) return
	if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
		canvas.width = w * dpr
		canvas.height = h * dpr
	}
	const ctx = canvas.getContext("2d")
	if (!ctx) return
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

	const styles = getComputedStyle(canvas)
	const fg = styles.getPropertyValue("--foreground").trim() || "#FAFAFA"
	const bg = styles.getPropertyValue("--background").trim() || "#06070A"
	ctx.fillStyle = meta.inverted ? fg : bg
	ctx.fillRect(0, 0, w, h)
	ctx.fillStyle = meta.inverted ? bg : fg

	const cell = meta.scale
	const cols = Math.ceil(w / cell)
	const rows = Math.ceil(h / cell)
	const time = (t % 60000) / 1000
	const cx = pointer.x * w
	const cy = pointer.y * h

	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			const x = c * cell
			const y = r * cell
			const dx = x - cx
			const dy = y - cy
			const dist = Math.sqrt(dx * dx + dy * dy)
			const wave =
				0.5 + 0.5 * Math.sin(dist / 90 - time * meta.speed * 1.6 + Math.sin(x / 160) * 1.2 + Math.cos(y / 140))
			const threshold = BAYER_8[r % 8][c % 8] / 64
			if (wave > threshold) ctx.fillRect(x, y, cell, cell)
		}
	}
}

export function BayerDither({ scale = 6, speed = 1, inverted = false, className, style, ...rest }: BayerDitherProps) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null)

	useEffect(() => {
		const canvas = canvasRef.current
		if (!canvas) return
		const meta: BayerMeta = { visible: false, scale, speed, inverted }
		;(canvas as HTMLCanvasElement & { __bayerMeta?: BayerMeta }).__bayerMeta = meta
		registry.add(canvas)
		const io = new IntersectionObserver(
			(entries) => {
				meta.visible = entries[0].isIntersecting
				if (meta.visible && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
					ensureLoop()
				}
			},
			{ rootMargin: "120px" },
		)
		io.observe(canvas)
		drawBayer(canvas, meta, 0)
		const staticMq = window.matchMedia("(prefers-reduced-motion: reduce)")
		const onStatic = () => {
			if (staticMq.matches) {
				if (raf) {
					cancelAnimationFrame(raf)
					raf = 0
				}
				drawBayer(canvas, meta, 0)
			} else if (meta.visible) {
				ensureLoop()
			}
		}
		staticMq.addEventListener?.("change", onStatic)
		return () => {
			io.disconnect()
			staticMq.removeEventListener?.("change", onStatic)
			registry.delete(canvas)
			if (registry.size === 0 && raf) {
				cancelAnimationFrame(raf)
				raf = 0
			}
		}
	}, [scale, speed, inverted])

	return (
		<canvas
			ref={canvasRef}
			role="img"
			aria-label="Ordered dither wave"
			className={className}
			style={{ display: "block", width: "100%", height: "100%", ...style }}
			{...rest}
		/>
	)
}
