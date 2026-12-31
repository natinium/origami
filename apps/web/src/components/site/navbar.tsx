"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { FoldMark, ThemeToggle } from "./theme"

const LINKS = [
	{ href: "/docs", label: "Docs" },
	{ href: "/docs#pricing", label: "Pricing" },
	{ href: "/setup", label: "Setup" },
]

export function Navbar({ onOpenSearch }: { onOpenSearch?: () => void }) {
	const [scrolled, setScrolled] = useState(false)

	useEffect(() => {
		const onScroll = () => setScrolled(window.scrollY > 8)
		onScroll()
		window.addEventListener("scroll", onScroll, { passive: true })
		return () => window.removeEventListener("scroll", onScroll)
	}, [])

	return (
		<header
			className="sticky top-0 z-50 w-full transition-colors"
			data-scrolled={scrolled || undefined}
			style={{
				background: scrolled ? "color-mix(in oklab, var(--background) 82%, transparent)" : "transparent",
				backdropFilter: scrolled ? "blur(10px)" : undefined,
				borderBottom: "1px solid transparent",
				...(scrolled ? { borderBottomColor: "var(--border)" } : {}),
			}}
			data-testid="navbar"
		>
			<nav className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-5">
				<Link
					href="/"
					className="inline-flex items-center gap-2 font-semibold tracking-tight"
					aria-label="Origami home"
				>
					<FoldMark />
					<span>Origami</span>
					<span className="ml-1 hidden rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline">
						shadcn-native
					</span>
				</Link>
				<div className="flex items-center gap-1.5">
					{LINKS.map((l) => (
						<Link key={l.href} href={l.href} className="ghost-pill hidden sm:inline-flex">
							{l.label}
						</Link>
					))}
					<button
						type="button"
						onClick={onOpenSearch}
						className="ghost-pill items-center gap-2 font-mono text-xs"
						aria-label="Search components"
						data-testid="search-trigger"
					>
						<svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
							<circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
							<path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
						</svg>
						<span className="hidden md:inline">Search</span>
						<kbd className="hidden rounded border border-border px-1 font-mono text-[10px] md:inline">⌘K</kbd>
					</button>
					<ThemeToggle />
					<Link
						href="/docs#pricing"
						className="ml-1 hidden items-center rounded-full px-4 py-1.5 text-sm font-semibold sm:inline-flex"
						style={{ background: "var(--origami-accent)", color: "#06070A" }}
					>
						Pro — $149
					</Link>
				</div>
			</nav>
		</header>
	)
}
