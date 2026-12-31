"use client"

import { useEffect, useState } from "react"

/** Origami theme toggle — dark "Obsidian Fold" default, light "Archival Paper". */
export function ThemeToggle({ className }: { className?: string }) {
	const [dark, setDark] = useState(true)

	useEffect(() => {
		setDark(document.documentElement.classList.contains("dark"))
	}, [])

	const toggle = () => {
		const next = !dark
		setDark(next)
		document.documentElement.classList.toggle("dark", next)
		try {
			localStorage.setItem("origami-theme", next ? "dark" : "light")
		} catch {
			/* private mode */
		}
	}

	return (
		<button
			type="button"
			onClick={toggle}
			aria-label={dark ? "Switch to Archival Paper (light)" : "Switch to Obsidian Fold (dark)"}
			className={
				className ??
				"inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:text-foreground"
			}
			data-testid="theme-toggle"
		>
			<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
				{dark ? (
					<path
						d="M12 3v2m0 14v2m9-9h-2M5 12H3m14.5-6.5l-1.4 1.4M7.9 16.1l-1.4 1.4m11 0l-1.4-1.4M7.9 7.9L6.5 6.5M16 12a4 4 0 11-8 0 4 4 0 018 0z"
						stroke="currentColor"
						strokeWidth="1.6"
						strokeLinecap="round"
					/>
				) : (
					<path
						d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"
						stroke="currentColor"
						strokeWidth="1.6"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				)}
			</svg>
		</button>
	)
}

/** Fold emblem — the Origami paper-fold mark. */
export function FoldMark({ size = 20, className }: { size?: number; className?: string }) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
			<path
				d="M4 4h10l6 6v10H10l-6-6V4z"
				fill="none"
				stroke="var(--origami-accent)"
				strokeWidth="1.6"
				strokeLinejoin="round"
			/>
			<path
				d="M14 4v6h6"
				fill="none"
				stroke="var(--origami-accent)"
				strokeWidth="1.1"
				opacity="0.65"
				strokeLinejoin="round"
			/>
			<path
				d="M4 14l6 6"
				fill="none"
				stroke="var(--origami-accent)"
				strokeWidth="1.1"
				opacity="0.4"
				strokeLinejoin="round"
			/>
		</svg>
	)
}
