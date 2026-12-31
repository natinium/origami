/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * Fold Tabs — Radix variant (origami-radix style).
 * Signature-identical to registry/primitives/base/fold-tabs.tsx.
 *
 * Gliding pill tab switcher on radix-ui Tabs with a measured spring
 * indicator (motion/react), tabular-nums count badges, and full keyboard
 * support (Left/Right/Home/End select, Tab enters/leaves the tablist).
 */
import { domAnimation, LazyMotion, m } from "motion/react"
import { Tabs } from "radix-ui"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import type { FoldTabItem, FoldTabsProps } from "../../contracts/fold-tabs-contract"

export type { FoldTabItem, FoldTabsProps }

export function FoldTabs({
	tabs,
	value,
	defaultValue,
	onValueChange,
	indicator = true,
	className,
	style,
	...rest
}: FoldTabsProps) {
	const [inner, setInner] = useState(defaultValue ?? tabs[0]?.id)
	const active = value ?? inner
	const [reduced, setReduced] = useState(false)

	useEffect(() => {
		const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
		const update = () => setReduced(mq.matches)
		update()
		mq.addEventListener("change", update)
		return () => mq.removeEventListener("change", update)
	}, [])

	const listRef = useRef<HTMLDivElement | null>(null)
	const tabRefs = useRef(new Map<string, HTMLElement>())
	const [pill, setPill] = useState<{ x: number; w: number } | null>(null)

	const measure = useCallback(() => {
		const list = listRef.current
		const el = active ? tabRefs.current.get(active) : undefined
		if (!list || !el) return setPill(null)
		const lr = list.getBoundingClientRect()
		const r = el.getBoundingClientRect()
		setPill({ x: r.left - lr.left, w: r.width })
	}, [active])

	useLayoutEffect(() => {
		measure()
		const ro = new ResizeObserver(measure)
		if (listRef.current) ro.observe(listRef.current)
		window.addEventListener("resize", measure)
		return () => {
			ro.disconnect()
			window.removeEventListener("resize", measure)
		}
	}, [measure])

	const select = useCallback(
		(id: string) => {
			setInner(id)
			onValueChange?.(id)
		},
		[onValueChange],
	)

	return (
		<LazyMotion features={domAnimation} strict>
			<Tabs.Root
				value={active}
				onValueChange={(v) => select(String(v))}
				style={{ display: "inline-grid", gap: 10, ...style }}
				className={className}
			>
				<Tabs.List
					ref={listRef}
					style={{
						position: "relative",
						display: "inline-flex",
						alignItems: "center",
						gap: 2,
						padding: 4,
						borderRadius: 16,
						border: "1px solid var(--border, rgba(255,255,255,0.08))",
						background: "color-mix(in oklab, var(--card, #0B0D13) 82%, transparent)",
						backdropFilter: "blur(10px)",
					}}
					data-testid={rest["data-testid"] ?? "origami-fold-tabs"}
				>
					{indicator && pill ? (
						<m.span
							aria-hidden="true"
							style={{
								position: "absolute",
								top: 4,
								left: 0,
								height: "calc(100% - 8px)",
								width: pill.w,
								borderRadius: 12,
								background: "color-mix(in oklab, var(--origami-accent, #818CF8) 16%, var(--background, #06070A))",
								border: "1px solid color-mix(in oklab, var(--origami-accent, #818CF8) 45%, var(--border, transparent))",
								zIndex: 0,
							}}
							initial={false}
							animate={{ x: pill.x, width: pill.w }}
							transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34, mass: 0.8 }}
							data-testid="origami-fold-tabs-indicator"
						/>
					) : null}
					{tabs.map((tab) => (
						<Tabs.Trigger
							key={tab.id}
							value={tab.id}
							ref={(el: HTMLButtonElement | null) => {
								if (el) tabRefs.current.set(tab.id, el)
								else tabRefs.current.delete(tab.id)
							}}
							data-tab-id={tab.id}
							style={{
								position: "relative",
								zIndex: 1,
								border: "none",
								background: "transparent",
								color: active === tab.id ? "var(--foreground, #FAFAFA)" : "var(--muted-foreground, #8E95A5)",
								fontSize: 13,
								fontWeight: 600,
								padding: "8px 14px",
								borderRadius: 12,
								cursor: "pointer",
								display: "inline-flex",
								alignItems: "center",
								gap: 7,
								outlineOffset: 2,
							}}
							onClick={() => select(tab.id)}
						>
							{tab.label}
							{typeof tab.count === "number" ? (
								<span
									style={{
										fontVariantNumeric: "tabular-nums",
										fontSize: 11,
										fontWeight: 700,
										padding: "1px 7px",
										borderRadius: 999,
										background: "color-mix(in oklab, var(--origami-accent, #818CF8) 18%, transparent)",
										color: "var(--origami-accent-ink, var(--origami-accent, #818CF8))",
									}}
								>
									{tab.count}
								</span>
							) : null}
						</Tabs.Trigger>
					))}
				</Tabs.List>
			</Tabs.Root>
		</LazyMotion>
	)
}
