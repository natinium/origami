/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
import type { ReactNode } from "react"

/**
 * Fold Dialog contract (Class 2 dual-variant).
 *
 * BOTH registry/primitives/base/fold-dialog.tsx and
 * registry/primitives/radix/fold-dialog.tsx must export `FoldDialog` and
 * `FoldDialogProps` assignable to this signature. The generated contract
 * check (apps/web/src/generated/contract-check.ts) fails tsc on any drift —
 * this mechanism caught a real `children` drift during Spike 5.
 */
export interface FoldDialogProps {
	/** controlled open state; omit to keep it uncontrolled */
	open?: boolean
	onOpenChange?: (open: boolean) => void
	/** trigger element; rendered as-is */
	trigger: ReactNode
	title: ReactNode
	description?: ReactNode
	children?: ReactNode
	className?: string
	"data-testid"?: string
}
