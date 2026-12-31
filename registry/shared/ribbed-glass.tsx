/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * <RibbedGlass> — SharedStudioEngine fluted-glass panel.
 *
 * One MODULE-LEVEL 2D canvas loop (30fps) composites every visible instance:
 * a shared offscreen gradient is refracted through vertical ribs per-canvas,
 * with a pointer-driven specular band. No WebGL context is ever created.
 *
 *  - IntersectionObserver per instance; the shared rAF runs only while at
 *    least one instance is on screen
 *  - prefers-reduced-motion → single static frame, no loop
 *  - tokens: --card / --background / --foreground / --origami-accent
 */
import { useEffect, useRef } from "react"

export interface RibbedGlassProps {
	ribCount?: number
	/** 0 = flat glass, 1 = full refraction */
	refract?: number
	className?: string
	style?: React.CSSProperties
	"data-testid"?: string
}

interface RegisteredCanvas {
	canvas: HTMLCanvasElement
	ribCount: number
	refract: number
	visible: boolean
}

const registry = new Set<RegisteredCanvas>()
let raf = 0
let lastTick = 0
const pointer = { x: -1, y: -1 }

const FRAME_MS = 1000 / 30

function ensureLoop() {
	if (raf || typeof window === "undefined") return
	if (!window.__origamiPointerBound) {
		window.addEventListener(
			"pointermove",
			(e) => {
				pointer.x = e.clientX
				pointer.y = e.clientY
			},
			{ passive: true },
		)
		window.__origamiPointerBound = true
	}
	const tick = (t: number) => {
		raf = 0
		if (t - lastTick < FRAME_MS) {
			raf = requestAnimationFrame(tick)
			return
		}
		lastTick = t
		let alive = false
		for (const entry of registry) {
			if (entry.visible) {
				draw(entry, t)
				alive = true
			}
		}
		if (alive) raf = requestAnimationFrame(tick)
	}
	raf = requestAnimationFrame(tick)
}

declare global {
	interface Window {
		__origamiPointerBound?: boolean
	}
}

function draw(entry: RegisteredCanvas, t: number) {
	const { canvas, ribCount, refract } = entry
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
	const card = styles.getPropertyValue("--card").trim() || "#0B0D13"
	const fg = styles.getPropertyValue("--foreground").trim() || "#FAFAFA"
	const accent = styles.getPropertyValue("--origami-accent").trim() || "#818CF8"

	// shared vertical gradient base (recomputed per frame — cheap)
	const grad = ctx.createLinearGradient(0, 0, w, h)
	grad.addColorStop(0, card)
	grad.addColorStop(0.55, accent)
	grad.addColorStop(1, card)

	const rect = canvas.getBoundingClientRect()
	const px = (pointer.x - rect.left) / Math.max(rect.width, 1)
	const py = (pointer.y - rect.top) / Math.max(rect.height, 1)

	const ribW = w / ribCount
	const time = (t % 60000) / 60000

	for (let i = 0; i < ribCount; i++) {
		const x0 = i * ribW
		const center = (i + 0.5) / ribCount
		// cylindrical refraction: shift the sampled gradient per rib
		const bend = Math.sin((center * 2 - 1) * Math.PI) * refract * 0.35
		const pointerPull = Number.isFinite(px) ? (px - center) * refract * 0.22 : 0
		const phase = center * 6 + time * 2 + bend + pointerPull
		const shade = 0.5 + 0.5 * Math.sin(phase)

		ctx.fillStyle = grad
		ctx.fillRect(x0, 0, ribW + 1, h)

		// rib shading: darker valley + brighter crest
		ctx.fillStyle = `rgba(0, 0, 0, ${0.32 * (1 - shade) * (0.4 + refract * 0.6)})`
		ctx.fillRect(x0, 0, ribW + 1, h)
		ctx.fillStyle = `rgba(255, 255, 255, ${0.2 * shade * (0.4 + refract * 0.6)})`
		ctx.fillRect(x0, 0, ribW + 1, h)

		// rib edge
		ctx.fillStyle = `rgba(255, 255, 255, ${0.05 + 0.06 * shade})`
		ctx.fillRect(x0, 0, 1, h)
	}

	// pointer specular band
	if (Number.isFinite(px) && px >= 0 && px <= 1) {
		const sx = px * w
		const spec = ctx.createRadialGradient(sx, py * h, 0, sx, py * h, Math.max(w, h) * 0.35)
		spec.addColorStop(0, `rgba(255,255,255,${0.14 + refract * 0.12})`)
		spec.addColorStop(1, "rgba(255,255,255,0)")
		ctx.fillStyle = spec
		ctx.fillRect(0, 0, w, h)
	}

	// faint animated sheen sweep keeps the surface alive
	const sheenX = (((time * 0.6) % 1.4) - 0.2) * w
	const sheen = ctx.createLinearGradient(sheenX - w * 0.15, 0, sheenX + w * 0.15, h)
	sheen.addColorStop(0, "rgba(255,255,255,0)")
	sheen.addColorStop(0.5, `rgba(255,255,255,${0.04 + 0.03 * refract})`)
	sheen.addColorStop(1, "rgba(255,255,255,0)")
	ctx.fillStyle = sheen
	ctx.fillRect(0, 0, w, h)

	// keep `fg` referenced for token liveness (used by poster modes)
	void fg
}

export function RibbedGlass({ ribCount = 24, refract = 0.6, className, style, ...rest }: RibbedGlassProps) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null)

	useEffect(() => {
		const canvas = canvasRef.current
		if (!canvas) return
		const entry: RegisteredCanvas = { canvas, ribCount, refract, visible: false }
		registry.add(entry)
		const io = new IntersectionObserver(
			(entries) => {
				entry.visible = entries[0].isIntersecting
				if (entry.visible && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
					ensureLoop()
				}
			},
			{ rootMargin: "120px" },
		)
		io.observe(canvas)
		// static first frame (also covers reduced-motion + SSR hydration paint)
		draw(entry, 0)
		const staticObserver = window.matchMedia("(prefers-reduced-motion: reduce)")
		const onStatic = () => {
			if (staticObserver.matches) {
				if (raf) {
					cancelAnimationFrame(raf)
					raf = 0
				}
				draw(entry, 0)
			} else if (entry.visible) {
				ensureLoop()
			}
		}
		staticObserver.addEventListener?.("change", onStatic)
		return () => {
			io.disconnect()
			staticObserver.removeEventListener?.("change", onStatic)
			registry.delete(entry)
			if (registry.size === 0 && raf) {
				cancelAnimationFrame(raf)
				raf = 0
			}
		}
	}, [ribCount, refract])

	return (
		<canvas
			ref={canvasRef}
			role="img"
			aria-label="Ribbed glass panel"
			className={className}
			style={{ display: "block", width: "100%", height: "100%", ...style }}
			{...rest}
		/>
	)
}
