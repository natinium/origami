/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
import type { ReactNode } from "react"

/**
 * Magnification Dock contract (Class 2 dual-variant).
 *
 * BOTH registry/primitives/base/magnification-dock.tsx and
 * registry/primitives/radix/magnification-dock.tsx must export
 * `MagnificationDock` and `MagnificationDockProps` assignable to this
 * signature. The generated contract check (apps/web/src/generated/
 * contract-check.ts) fails tsc on any drift between the Base UI and Radix
 * variants — same mechanism that guards fold-dialog.
 */
export interface DockItem {
	/** stable id, reported to onItemActivate */
	id: string
	/** accessible label (also the tooltip text) */
	label: string
	/** icon or glyph node (usually 20–24px) */
	icon: ReactNode
	/** optional count badge (tabular-nums) */
	badge?: number
}

export interface MagnificationDockProps {
	items: DockItem[]
	/** id of the active item (highlighted) */
	activeId?: string
	/** called with the item id on click / Enter / Space */
	onItemActivate?: (id: string) => void
	/** max scale of the hovered item (default 1.6) */
	magnification?: number
	/** items outside the hover falloff keep this scale (default 1) */
	baseScale?: number
	/** neighbor falloff radius in px (default 90) */
	radius?: number
	className?: string
	style?: React.CSSProperties
	"data-testid"?: string
}
