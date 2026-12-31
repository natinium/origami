/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

import { useState } from "react"
import { FoldDialog } from "@/components/fold-dialog"

export default function FoldDialogDemo() {
	const [open, setOpen] = useState(false)
	return (
		<div style={{ display: "grid", placeItems: "center", minHeight: 280 }}>
			<FoldDialog
				open={open}
				onOpenChange={setOpen}
				trigger="Open fold dialog"
				title="Paper folds both ways"
				description="Same signature on @base-ui/react and radix-ui — swap styles, never call sites."
			>
				<p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--muted-foreground, #8E95A5)" }}>
					This dialog was installed from <code>@origami/fold-dialog</code>. The Class 2 contract typecheck keeps both
					primitive variants signature-identical.
				</p>
			</FoldDialog>
		</div>
	)
}
