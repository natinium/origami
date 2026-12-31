"use client"

import { useCallback, useEffect, useState } from "react"

/**
 * Pro docs unlock — license key validated client-side against Polar's
 * customer-portal validate endpoint (no auth needed on that endpoint,
 * verified in Phase 1). Key stored in localStorage; nothing is sent anywhere
 * else. Real validation requires the founder's Polar org:
 * [AWAITING FOUNDER POLAR KEYS]
 */
const STORAGE_KEY = "origami-license"

export function getStoredLicense(): string | null {
	try {
		return localStorage.getItem(STORAGE_KEY)
	} catch {
		return null
	}
}

export interface UnlockState {
	key: string | null
	status: "idle" | "checking" | "valid" | "invalid" | "error"
	message: string
}

export function useLicense(): UnlockState & {
	setKey: (k: string) => void
	validate: (k: string) => Promise<void>
	clear: () => void
} {
	const [state, setState] = useState<UnlockState>({ key: null, status: "idle", message: "" })

	useEffect(() => {
		const stored = getStoredLicense()
		if (stored) setState({ key: stored, status: "valid", message: "Unlocked — license stored locally." })
	}, [])

	const validate = useCallback(async (key: string) => {
		setState({ key, status: "checking", message: "Validating with Polar…" })
		try {
			const res = await fetch("https://api.polar.sh/v1/customer-portal/license-keys/validate", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ license_key: key }),
			})
			if (res.ok) {
				const data = (await res.json()) as { status?: string }
				if (data.status === "active" || data.status === "granted") {
					localStorage.setItem(STORAGE_KEY, key)
					setState({ key, status: "valid", message: "Unlocked — license stored locally." })
					return
				}
				setState({ key, status: "invalid", message: `License status: ${data.status ?? "unknown"}` })
				return
			}
			setState({ key, status: "invalid", message: "Polar rejected this key." })
		} catch (err) {
			setState({
				key,
				status: "error",
				message: `Validation unreachable (${err instanceof Error ? err.message : "network"}) — the key will be checked live once the Polar org is connected.`,
			})
		}
	}, [])

	const setKey = useCallback((k: string) => {
		localStorage.setItem(STORAGE_KEY, k)
		setState({ key: k, status: "valid", message: "Unlocked — license stored locally." })
	}, [])

	const clear = useCallback(() => {
		localStorage.removeItem(STORAGE_KEY)
		setState({ key: null, status: "idle", message: "" })
	}, [])

	return { ...state, setKey, validate, clear }
}

export function UnlockModal({
	open,
	onClose,
	license,
}: {
	open: boolean
	onClose: () => void
	license: ReturnType<typeof useLicense>
}) {
	const [input, setInput] = useState("")
	if (!open) return null

	return (
		<div
			className="fixed inset-0 z-[70] grid place-items-center bg-black/55 px-4 backdrop-blur-sm"
			role="dialog"
			aria-modal="true"
			aria-label="Unlock Pro docs"
			data-testid="unlock-modal"
		>
			<button type="button" aria-label="Close" className="absolute inset-0 cursor-default" onClick={onClose} />
			<div className="border-specular relative w-full max-w-md rounded-2xl bg-card p-6 shadow-2xl">
				<h3 className="text-lg font-semibold tracking-tight">Unlock Pro docs</h3>
				<p className="mt-1 text-sm leading-relaxed text-muted-foreground">
					Paste your <code className="font-mono">ORIGAMI-…</code> license key from the Polar customer portal. It is
					validated once and stored in this browser only.
				</p>
				<input
					value={input}
					onChange={(e) => setInput(e.target.value)}
					placeholder="ORIGAMI-XXXXXXXX-XXXX-XXXX"
					className="mt-4 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 font-mono text-sm outline-none"
					data-testid="unlock-input"
				/>
				<div className="mt-3 flex items-center gap-2">
					<button
						type="button"
						onClick={() => license.validate(input)}
						disabled={!input.trim() || license.status === "checking"}
						className="rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-50"
						style={{ background: "var(--origami-accent)", color: "#06070A" }}
						data-testid="unlock-submit"
					>
						{license.status === "checking" ? "Checking…" : "Validate"}
					</button>
					{license.key ? (
						<button
							type="button"
							onClick={license.clear}
							className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
						>
							Forget key
						</button>
					) : null}
				</div>
				{license.message ? (
					<p className="mt-3 text-xs leading-relaxed text-muted-foreground" data-testid="unlock-message">
						{license.message}
					</p>
				) : null}
			</div>
		</div>
	)
}
