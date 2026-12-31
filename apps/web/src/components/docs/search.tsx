"use client"

import { useEffect, useMemo, useState } from "react"

/**
 * ⌘K global search modal — arrow/enter navigation over the registry manifest.
 * Also mounted by the navbar's Search button.
 */
export function SearchModal({
	open,
	onClose,
	items,
}: {
	open: boolean
	onClose: () => void
	items: Array<{ name: string; title: string; description: string; tier: "free" | "pro" }>
}) {
	const [query, setQuery] = useState("")
	const [cursor, setCursor] = useState(0)

	const results = useMemo(() => {
		const q = query.trim().toLowerCase()
		if (!q) return items.slice(0, 8)
		return items.filter((i) => `${i.name} ${i.title} ${i.description}`.toLowerCase().includes(q)).slice(0, 8)
	}, [items, query])

	useEffect(() => {
		if (!open) return
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") onClose()
			if (e.key === "ArrowDown") {
				e.preventDefault()
				setCursor((c) => Math.min(c + 1, results.length - 1))
			}
			if (e.key === "ArrowUp") {
				e.preventDefault()
				setCursor((c) => Math.max(c - 1, 0))
			}
			if (e.key === "Enter" && results[cursor]) {
				window.location.assign(`/docs/${results[cursor].name}`)
				onClose()
			}
		}
		window.addEventListener("keydown", onKey)
		return () => window.removeEventListener("keydown", onKey)
	}, [open, results, cursor, onClose])

	if (!open) return null

	return (
		<div
			className="fixed inset-0 z-[70] grid place-items-start justify-center bg-black/55 px-4 pt-[14vh] backdrop-blur-sm"
			data-testid="search-modal"
			role="dialog"
			aria-modal="true"
			aria-label="Search components"
		>
			<button type="button" aria-label="Close search" className="absolute inset-0 cursor-default" onClick={onClose} />
			<div className="border-specular relative w-full max-w-lg overflow-hidden rounded-2xl bg-card shadow-2xl">
				<input
					value={query}
					onChange={(e) => {
						setQuery(e.target.value)
						setCursor(0)
					}}
					placeholder="Search components, shaders, primitives…"
					className="w-full border-b border-border bg-transparent px-4 py-3.5 text-sm outline-none placeholder:text-muted-foreground"
					data-testid="search-input"
				/>
				<ul className="max-h-72 overflow-auto py-1">
					{results.length === 0 ? (
						<li className="px-4 py-6 text-center text-sm text-muted-foreground">
							No matches — try “fold” or “dither”.
						</li>
					) : (
						results.map((r, i) => (
							<li key={r.name}>
								<a
									href={`/docs/${r.name}`}
									onPointerEnter={() => setCursor(i)}
									className="flex items-center gap-3 px-4 py-2.5 text-sm"
									data-active={cursor === i || undefined}
									style={{ background: cursor === i ? "var(--accent)" : undefined }}
									data-testid={`search-result-${r.name}`}
								>
									<span className="font-medium">{r.title}</span>
									<span
										className="ml-auto rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase"
										style={{ color: r.tier === "pro" ? "var(--origami-accent)" : "var(--muted-foreground)" }}
									>
										{r.tier}
									</span>
								</a>
							</li>
						))
					)}
				</ul>
				<div className="flex items-center gap-3 border-t border-border px-4 py-2 font-mono text-[10px] text-muted-foreground">
					<span>↑↓ navigate</span>
					<span>⏎ open</span>
					<span>esc close</span>
				</div>
			</div>
		</div>
	)
}

/** Keyboard shortcut hook — ⌘K / Ctrl+K */
export function useCmdK(onOpen: () => void) {
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
				e.preventDefault()
				onOpen()
			}
		}
		window.addEventListener("keydown", onKey)
		return () => window.removeEventListener("keydown", onKey)
	}, [onOpen])
}
