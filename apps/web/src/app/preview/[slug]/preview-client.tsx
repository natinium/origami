"use client"

import { useEffect, useMemo, useState } from "react"
import { DemoRenderer } from "@/components/docs/demo-loader"
import { PRESET_META, type PresetId, presetPreviewVars } from "@/lib/theme-presets"

const ACCENTS: Record<string, string> = {
	sapphire: "#818CF8",
	vermilion: "#E84D24",
	platinum: "#E4E4E7",
}

interface PreviewTheme {
	preset: PresetId
	accent: string
	radius: number
}

const sanitize = (t: PreviewTheme): PreviewTheme => ({
	preset: PRESET_META[t.preset] ? t.preset : "obsidian",
	accent: ACCENTS[t.accent] ? t.accent : "sapphire",
	radius: Number.isFinite(t.radius) ? Math.min(1.25, Math.max(0, t.radius)) : 0.75,
})

/**
 * Clean full-viewport preview surface used by Class 3 iframe embeds + Playwright audits.
 *
 * Theme wiring (Phase 3A): accepts ?preset=&accent=&radius= query params AND
 * `postMessage({ type: "origami-theme", preset, accent, radius })` from the
 * Customizer iframe embed — applied live as CSS variables, so free playgrounds
 * AND compiled Pro landing pages re-token instantly.
 */
export function PreviewClient({ slug }: { slug: string }) {
	const [theme, setTheme] = useState<PreviewTheme>({ preset: "obsidian", accent: "sapphire", radius: 0.75 })

	useEffect(() => {
		const sp = new URLSearchParams(window.location.search)
		setTheme(
			sanitize({
				preset: (sp.get("preset") as PresetId) ?? "obsidian",
				accent: sp.get("accent") ?? "sapphire",
				radius: Number(sp.get("radius") ?? "0.75"),
			}),
		)
	}, [])

	useEffect(() => {
		const onMsg = (e: MessageEvent) => {
			const d = e.data as Partial<PreviewTheme> & { type?: string }
			if (d?.type !== "origami-theme") return
			setTheme(
				sanitize({
					preset: (d.preset as PresetId) ?? "obsidian",
					accent: d.accent ?? "sapphire",
					radius: Number(d.radius ?? 0.75),
				}),
			)
		}
		window.addEventListener("message", onMsg)
		return () => window.removeEventListener("message", onMsg)
	}, [])

	const vars = useMemo(
		() =>
			({
				...(presetPreviewVars(theme.preset) as Record<string, string>),
				"--origami-accent": ACCENTS[theme.accent],
			}) as React.CSSProperties,
		[theme],
	)

	return (
		<div
			className="min-h-screen"
			data-testid="preview-surface"
			data-slug={slug}
			data-preset={theme.preset}
			style={{
				...vars,
				background: "var(--background)",
				color: "var(--foreground)",
				borderRadius: `${theme.radius}rem`,
			}}
		>
			<DemoRenderer name={slug} />
		</div>
	)
}
