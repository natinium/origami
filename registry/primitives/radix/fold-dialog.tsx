/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * Fold Dialog — Radix variant (origami-radix style).
 * Signature-identical to registry/primitives/base/fold-dialog.tsx.
 */
import { Dialog } from "radix-ui"
import type { FoldDialogProps } from "../../contracts/fold-dialog-contract"

export type { FoldDialogProps }

export function FoldDialog({
	open,
	onOpenChange,
	trigger,
	title,
	description,
	children,
	className,
	...rest
}: FoldDialogProps) {
	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog.Trigger asChild>
				<button
					type="button"
					style={{
						display: "inline-flex",
						padding: "10px 18px",
						borderRadius: 12,
						border: "1px solid var(--border, rgba(255,255,255,0.08))",
						background: "var(--card, #0B0D13)",
						color: "var(--foreground, #FAFAFA)",
						fontSize: 14,
						fontWeight: 600,
						cursor: "pointer",
					}}
				>
					{trigger}
				</button>
			</Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Overlay
					style={{
						position: "fixed",
						inset: 0,
						background: "rgba(0, 0, 0, 0.55)",
						backdropFilter: "blur(6px)",
						transition: "opacity 200ms ease",
					}}
				/>
				<Dialog.Content
					className={className}
					data-testid={rest["data-testid"] ?? "origami-fold-dialog"}
					style={{
						position: "fixed",
						top: "50%",
						left: "50%",
						transform: "translate(-50%, -50%)",
						width: "min(92vw, 460px)",
						borderRadius: 18,
						border: "1px solid var(--border, rgba(255,255,255,0.10))",
						background: "var(--card, #0B0D13)",
						color: "var(--foreground, #FAFAFA)",
						padding: 24,
						display: "grid",
						gap: 10,
						boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
						transformOrigin: "center",
						transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease",
					}}
				>
					<Dialog.Title style={{ margin: 0, fontSize: 18, fontWeight: 650 }}>{title}</Dialog.Title>
					{description ? (
						<Dialog.Description
							style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--muted-foreground, #8E95A5)" }}
						>
							{description}
						</Dialog.Description>
					) : null}
					{children}
					<Dialog.Close asChild>
						<button
							type="button"
							style={{
								marginTop: 6,
								justifySelf: "end",
								padding: "8px 14px",
								borderRadius: 10,
								border: "1px solid var(--border, rgba(255,255,255,0.08))",
								background: "transparent",
								color: "inherit",
								fontSize: 13,
								fontWeight: 600,
								cursor: "pointer",
							}}
						>
							Close
						</button>
					</Dialog.Close>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	)
}
