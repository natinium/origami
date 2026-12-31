"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { ALL_ITEMS, CATEGORIES } from "@/lib/registry"

type TierFilter = "all" | "free" | "pro"
type Mode = "grid" | "list"

export function CatalogClient() {
	const [tier, setTier] = useState<TierFilter>("all")
	const [category, setCategory] = useState<string>("all")
	const [query, setQuery] = useState("")
	const [mode, setMode] = useState<Mode>("grid")

	const visible = useMemo(() => {
		const q = query.trim().toLowerCase()
		return ALL_ITEMS.filter((i) => {
			if (tier !== "all" && i.tier !== tier) return false
			if (category !== "all" && i.category !== category) return false
			if (q && !`${i.name} ${i.title} ${i.description}`.toLowerCase().includes(q)) return false
			return true
		})
	}, [tier, category, query])

	return (
		<div className="grid gap-5">
			<div className="flex flex-wrap items-center gap-2" data-testid="catalog-filters">
				<input
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					placeholder="Filter…"
					className="w-40 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm outline-none"
					data-testid="catalog-filter-input"
				/>
				{(["all", "free", "pro"] as TierFilter[]).map((t) => (
					<button
						key={t}
						type="button"
						onClick={() => setTier(t)}
						className="ghost-pill border border-border"
						data-active={tier === t || undefined}
					>
						{t === "all" ? "All" : t === "free" ? "Free" : "Pro"}
					</button>
				))}
				<button
					type="button"
					onClick={() => setCategory("all")}
					className="ghost-pill border border-border"
					data-active={category === "all" || undefined}
				>
					All categories
				</button>
				{CATEGORIES.filter((c) => c !== "infrastructure" || tier === "all").map((c) => (
					<button
						key={c}
						type="button"
						onClick={() => setCategory(c)}
						className="ghost-pill border border-border"
						data-active={category === c || undefined}
					>
						{c}
					</button>
				))}
				<span className="ml-auto flex gap-1">
					<button
						type="button"
						onClick={() => setMode("grid")}
						className="ghost-pill border border-border"
						data-active={mode === "grid" || undefined}
						aria-label="Grid view"
					>
						▦
					</button>
					<button
						type="button"
						onClick={() => setMode("list")}
						className="ghost-pill border border-border"
						data-active={mode === "list" || undefined}
						aria-label="List view"
					>
						≡
					</button>
				</span>
			</div>

			<div
				className={mode === "grid" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-2"}
				data-testid="catalog-grid"
			>
				{visible.map((item) => (
					<Link
						key={item.name}
						href={`/docs/${item.slug}`}
						className={
							mode === "grid"
								? "group border-specular grid gap-2 rounded-xl bg-card p-4 transition-transform hover:-translate-y-0.5"
								: "border-specular flex items-center gap-3 rounded-xl bg-card px-4 py-3"
						}
						data-testid={`catalog-item-${item.name}`}
					>
						<span className="flex items-center gap-2 font-semibold">
							{item.title}
							<span
								className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase"
								style={{ color: item.tier === "pro" ? "var(--orgami-accent-ink)" : "var(--muted-foreground)" }}
							>
								{item.tier}
							</span>
						</span>
						{mode === "grid" ? (
							<span className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{item.description}</span>
						) : (
							<span className="ml-auto truncate text-xs text-muted-foreground">{item.category}</span>
						)}
					</Link>
				))}
				{visible.length === 0 ? (
					<p className="py-10 text-center text-sm text-muted-foreground">Nothing matches those filters.</p>
				) : null}
			</div>
		</div>
	)
}
