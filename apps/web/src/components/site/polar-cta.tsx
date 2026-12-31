"use client"

import type { PolarEmbedCheckout } from "@polar-sh/checkout/embed"
import { useCallback, useRef, useState } from "react"

/**
 * Polar Embedded Checkout CTA (Spike 4b contract).
 * - lazy import on click — zero SSR surface, static-export safe
 * - graceful fallback while NEXT_PUBLIC_POLAR_CHECKOUT_URL is unset
 *   [AWAITING FOUNDER POLAR KEYS]
 * - the success event NEVER grants access — license keys arrive via the
 *   Polar webhook and the customer portal.
 */
export function PolarCheckoutButton({ className, label }: { className?: string; label?: string }) {
	const [status, setStatus] = useState<"idle" | "loading" | "error" | "fallback">("idle")
	const [detail, setDetail] = useState<string>("")
	const checkoutRef = useRef<PolarEmbedCheckout | null>(null)

	const checkoutUrl = process.env.NEXT_PUBLIC_POLAR_CHECKOUT_URL

	const open = useCallback(async () => {
		if (!checkoutUrl) {
			setStatus("fallback")
			setDetail("Checkout opens the moment the Polar org is connected.")
			return
		}
		try {
			setStatus("loading")
			setDetail("")
			const mod = await import("@polar-sh/checkout/embed")
			const checkout = await mod.PolarEmbedCheckout.create(checkoutUrl, {
				theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
			})
			checkoutRef.current = checkout
			checkout.addEventListener("success", () => {
				// Architect rule: access is granted via webhook → license key only.
				setDetail("Payment received — your license key is waiting in the Polar customer portal.")
			})
			checkout.addEventListener("close", () => setStatus("idle"))
		} catch (err) {
			setStatus("error")
			setDetail(err instanceof Error ? err.message : String(err))
		}
	}, [checkoutUrl])

	return (
		<div className="grid gap-2">
			<button
				type="button"
				onClick={open}
				data-status={status}
				className={
					className ?? "inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold"
				}
				style={className ? undefined : { background: "var(--origami-accent)", color: "#06070A" }}
				data-testid="polar-checkout"
			>
				{label ?? "Get Origami Pro — $149 lifetime"}
			</button>
			{status === "fallback" ? (
				<span className="font-mono text-[11px] leading-relaxed text-muted-foreground" data-testid="polar-fallback">
					[AWAITING FOUNDER POLAR KEYS] — {detail}
				</span>
			) : null}
			{detail && status !== "fallback" ? <span className="text-xs text-muted-foreground">{detail}</span> : null}
		</div>
	)
}
