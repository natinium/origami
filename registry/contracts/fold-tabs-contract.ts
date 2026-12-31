/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
import type { ReactNode } from "react"

/**
 * Fold Tabs contract (Class 2 dual-variant).
 *
 * BOTH registry/primitives/base/fold-tabs.tsx and
 * registry/primitives/radix/fold-tabs.tsx must export `FoldTabs` and
 * `FoldTabsProps` assignable to this signature. The generated contract
 * check (apps/web/src/generated/contract-check.ts) fails tsc on any drift.
 */
export interface FoldTabItem {
	/** stable id — the controlled value */
	id: string
	label: ReactNode
	/** optional count badge rendered in tabular-nums */
	count?: number
}

export interface FoldTabsProps {
	tabs: FoldTabItem[]
	/** controlled active tab id */
	value?: string
	/** uncontrolled initial tab id (defaults to tabs[0].id) */
	defaultValue?: string
	/** fired on click and on Left/Right/Home/End keyboard selection */
	onValueChange?: (id: string) => void
	/** visually render the gliding pill indicator */
	indicator?: boolean
	className?: string
	style?: React.CSSProperties
	"data-testid"?: string
}
