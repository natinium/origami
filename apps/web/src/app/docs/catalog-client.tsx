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
	const [landing, setLanding] = useState(false)

	const landingCount = useMemo(() => ALL_ITEMS.filter((i) => i.class === 3).length, [])

	const visible = useMemo(() => {
		const q = query.trim().toLowerCase()
		return ALL_ITEMS.filter((i) => {
			if (tier !== "all" && i.tier !== tier) return false
			if (category !== "all" && i.category !== category) return false
			if (landing && i.class !== 3) return false
			if (q && !`${i.name} ${i.title} ${i.description}`.toLowerCase().includes(q)) return false
			return true
		})
	}, [tier, category, query, landing])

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
				<button
					type="button"
					onClick={() => setLanding((v) => !v)}
					className="ghost-pill border border-border"
					data-active={landing || undefined}
					data-testid="catalog-filter-landing"
				>
					Landing pages ({landingCount})
				</button>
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
					<div
						key={item.name}
						className={
							mode === "grid"
								? "border-specular group grid gap-2 rounded-xl bg-card p-4 transition-transform hover:-translate-y-0.5"
								: "border-specular flex items-center gap-3 rounded-xl bg-card px-4 py-3"
						}
						data-testid={`catalog-item-${item.name}`}
					>
						<span className="flex items-center gap-2 font-semibold">
							<Link
								href={`/docs/${item.slug}`}
								className="flex items-center gap-2"
								data-testid={`catalog-link-${item.name}`}
							>
								{item.title}
							</Link>
							<span
								className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase"
								style={{ color: item.tier === "pro" ? "var(--origami-accent-ink)" : "var(--muted-foreground)" }}
							>
								{item.tier}
							</span>
							{item.class === 3 ? (
								<a
									href={`/preview/${item.slug}`}
									className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground hover:text-foreground"
									data-testid={`catalog-preview-${item.name}`}
								>
									Preview ↗
								</a>
							) : null}
						</span>
						{mode === "grid" ? (
							<span className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{item.description}</span>
						) : (
							<span className="ml-auto truncate text-xs text-muted-foreground">{item.category}</span>
						)}
					</div>
				))}
				{visible.length === 0 ? (
					<p className="py-10 text-center text-sm text-muted-foreground">Nothing matches those filters.</p>
				) : null}
			</div>
		</div>
	)
}
