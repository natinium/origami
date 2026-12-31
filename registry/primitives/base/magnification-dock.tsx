/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * Magnification Dock — Base UI variant (origami-base style).
 * Signature-identical to registry/primitives/radix/magnification-dock.tsx.
 *
 * Floating glass dock with spring neighbor magnification (motion/react
 * useSpring over per-item pointer distance), keyboard Tab + Arrow navigation
 * with a roving tabindex, tooltips via @base-ui/react/tooltip, and optional
 * tabular-nums badges. prefers-reduced-motion pins every scale to 1.
 */
import { Tooltip } from "@base-ui/react/tooltip"
import { domAnimation, LazyMotion, m, useMotionValue, useSpring, useTransform } from "motion/react"
import { useCallback, useEffect, useRef, useState } from "react"
import type { DockItem, MagnificationDockProps } from "../../contracts/magnification-dock-contract"

export type { DockItem, MagnificationDockProps }

function DockItemButton({
	item,
	active,
	magnification,
	baseScale,
	radius,
	pointerX,
	reduced,
	onActivate,
	onNavigate,
}: {
	item: DockItem
	active: boolean
	magnification: number
	baseScale: number
	radius: number
	pointerX: ReturnType<typeof useMotionValue<number>>
	reduced: boolean
	onActivate: (id: string) => void
	onNavigate: (e: React.KeyboardEvent, id: string) => void
}) {
	const btnRef = useRef<HTMLButtonElement | null>(null)
	const center = useRef(-1)

	// distance from the pointer to THIS button's center, in client px
	const distance = useTransform(pointerX, (px: number) => {
		if (px < 0 || center.current < 0) return radius * 4
		return Math.abs(px - center.current)
	})
	const rawScale = useTransform(distance, [0, radius, radius * 2], [magnification, baseScale, baseScale], {
		clamp: true,
	})
	const scale = useSpring(rawScale, { stiffness: 420, damping: 30, mass: 0.7 })
	const lift = useTransform(scale, (s: number) => -(s - baseScale) * 9)

	const measure = useCallback(() => {
		const el = btnRef.current
		if (!el) return
		center.current = el.getBoundingClientRect().left + el.getBoundingClientRect().width / 2
	}, [])

	useEffect(() => {
		measure()
		const ro = new ResizeObserver(measure)
		if (btnRef.current) ro.observe(btnRef.current)
		window.addEventListener("resize", measure)
		return () => {
			ro.disconnect()
			window.removeEventListener("resize", measure)
		}
	}, [measure])

	return (
		<Tooltip.Root>
			<Tooltip.Trigger
				render={
					<m.button
						ref={btnRef}
						type="button"
						aria-label={item.label}
						aria-current={active || undefined}
						onClick={() => onActivate(item.id)}
						onKeyDown={(e: React.KeyboardEvent) => onNavigate(e, item.id)}
						onPointerEnter={measure}
						style={{
							scale: reduced ? baseScale : scale,
							y: reduced ? 0 : lift,
							transformOrigin: "center bottom",
							position: "relative",
							width: 52,
							height: 52,
							borderRadius: 14,
							display: "grid",
							placeItems: "center",
							fontSize: 19,
							cursor: "pointer",
							outline: "none",
							border:
								"1px solid " +
								(active
									? "color-mix(in oklab, var(--origami-accent, #818CF8) 55%, var(--border, transparent))"
									: "var(--border, rgba(255,255,255,0.08))"),
							background: active
								? "color-mix(in oklab, var(--origami-accent, #818CF8) 14%, var(--card, #0B0D13))"
								: "var(--card, #0B0D13)",
							color: active ? "var(--origami-accent, #818CF8)" : "var(--foreground, #FAFAFA)",
							transition: "border-color 200ms ease, background 200ms ease, color 200ms ease",
						}}
						onFocus={(e: React.FocusEvent<HTMLButtonElement>) => {
							e.currentTarget.style.boxShadow =
								"0 0 0 3px color-mix(in oklab, var(--origami-accent, #818CF8) 32%, transparent)"
						}}
						onBlur={(e: React.FocusEvent<HTMLButtonElement>) => {
							e.currentTarget.style.boxShadow = "none"
						}}
					/>
				}
			>
				{item.icon}
				{typeof item.badge === "number" ? (
					<span
						aria-hidden="true"
						style={{
							position: "absolute",
							top: -7,
							right: -7,
							minWidth: 18,
							height: 18,
							padding: "0 4px",
							borderRadius: 999,
							fontSize: 10,
							fontWeight: 700,
							fontVariantNumeric: "tabular-nums",
							display: "grid",
							placeItems: "center",
							background: "var(--origami-accent, #818CF8)",
							color: "#06070A",
						}}
					>
						{item.badge}
					</span>
				) : null}
			</Tooltip.Trigger>
			<Tooltip.Portal>
				<Tooltip.Positioner sideOffset={10}>
					<Tooltip.Popup
						style={{
							padding: "5px 10px",
							borderRadius: 8,
							fontSize: 12,
							fontWeight: 600,
							background: "var(--popover, #0B0D13)",
							color: "var(--foreground, #FAFAFA)",
							border: "1px solid var(--border, rgba(255,255,255,0.08))",
							boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
						}}
					>
						{item.label}
					</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	)
}

export function MagnificationDock({
	items,
	activeId,
	onItemActivate,
	magnification = 1.6,
	baseScale = 1,
	radius = 90,
	className,
	style,
	...rest
}: MagnificationDockProps) {
	// pointer X in client space — every button measures its own center
	const pointerX = useMotionValue(-1)
	const [reduced, setReduced] = useState(false)

	useEffect(() => {
		const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
		const update = () => setReduced(mq.matches)
		update()
		mq.addEventListener("change", update)
		return () => mq.removeEventListener("change", update)
	}, [])

	const onNavigate = useCallback(
		(e: React.KeyboardEvent, currentId: string) => {
			const ids = items.map((i) => i.id)
			const idx = ids.indexOf(currentId)
			if (idx < 0) return
			const focusAt = (i: number) => {
				const btn = (e.currentTarget as HTMLElement).closest("[data-origami-dock]")?.querySelectorAll("button")[i]
				btn?.focus()
			}
			if (e.key === "ArrowRight") {
				focusAt((idx + 1) % ids.length)
				e.preventDefault()
			} else if (e.key === "ArrowLeft") {
				focusAt((idx - 1 + ids.length) % ids.length)
				e.preventDefault()
			} else if (e.key === "Home") {
				focusAt(0)
				e.preventDefault()
			} else if (e.key === "End") {
				focusAt(ids.length - 1)
				e.preventDefault()
			}
		},
		[items],
	)

	return (
		<LazyMotion features={domAnimation} strict>
			<Tooltip.Provider>
				<div
					className={className}
					data-origami-dock=""
					style={{
						display: "inline-flex",
						alignItems: "flex-end",
						gap: 8,
						padding: "10px 12px",
						borderRadius: 22,
						border: "1px solid var(--border, rgba(255,255,255,0.08))",
						background: "color-mix(in oklab, var(--card, #0B0D13) 78%, transparent)",
						backdropFilter: "blur(14px)",
						boxShadow: "0 22px 60px rgba(0,0,0,0.35)",
						...style,
					}}
					onPointerMove={(e) => pointerX.set(e.clientX)}
					onPointerLeave={() => pointerX.set(-1)}
					data-testid={rest["data-testid"] ?? "origami-magnification-dock"}
				>
					{items.map((item) => (
						<DockItemButton
							key={item.id}
							item={item}
							active={activeId === item.id}
							magnification={magnification}
							baseScale={baseScale}
							radius={radius}
							pointerX={pointerX}
							reduced={reduced}
							onActivate={(id) => onItemActivate?.(id)}
							onNavigate={onNavigate}
						/>
					))}
				</div>
			</Tooltip.Provider>
		</LazyMotion>
	)
}
