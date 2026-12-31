/**
 * Origami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://origami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * <FoldStarterPage> — Class 3 complete starter landing page.
 * Authored against FINAL install paths (@/components/…) exactly as a consumer
 * receives it. Composes @origami/fold-card + @origami/hold-confirm.
 */
import { FoldCard } from "@/components/fold-card"
import { HoldConfirm } from "@/components/hold-confirm"

export function FoldStarterPage() {
	return (
		<main
			style={{
				minHeight: "100vh",
				background: "var(--background, #06070A)",
				color: "var(--foreground, #FAFAFA)",
				fontFamily: "var(--font-sans, system-ui, sans-serif)",
				display: "grid",
			}}
		>
			<header
				style={{
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					padding: "20px clamp(20px, 6vw, 64px)",
					borderBottom: "1px solid var(--border, rgba(255,255,255,0.08))",
				}}
			>
				<span
					style={{ display: "inline-flex", alignItems: "center", gap: 10, fontWeight: 700, letterSpacing: "-0.01em" }}
				>
					<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
						<path d="M4 4h10l6 6v10H10l-6-6V4z" fill="none" stroke="var(--origami-accent, #818CF8)" strokeWidth="1.6" />
						<path d="M14 4v6h6" fill="none" stroke="var(--origami-accent, #818CF8)" strokeWidth="1.2" opacity="0.7" />
					</svg>
					Fold Starter
				</span>
				<nav
					aria-label="Sections"
					style={{ display: "flex", gap: 18, fontSize: 13, color: "var(--muted-foreground, #8E95A5)" }}
				>
					<a href="#features" style={{ color: "inherit", textDecoration: "none" }}>
						Features
					</a>
					<a href="#ship" style={{ color: "inherit", textDecoration: "none" }}>
						Ship
					</a>
				</nav>
			</header>

			<section
				style={{
					padding: "clamp(64px, 12vw, 140px) clamp(20px, 6vw, 64px)",
					display: "grid",
					gap: 20,
					maxWidth: 880,
				}}
			>
				<span
					style={{
						fontSize: 12,
						letterSpacing: "0.18em",
						textTransform: "uppercase",
						color: "var(--muted-foreground, #8E95A5)",
					}}
				>
					shadcn-native · free · mit
				</span>
				<h1
					style={{
						margin: 0,
						fontSize: "clamp(40px, 7vw, 76px)",
						lineHeight: 1.02,
						letterSpacing: "-0.03em",
						fontWeight: 700,
					}}
				>
					Fold your product
					<br />
					<em
						style={{
							fontFamily: "var(--font-serif, Georgia, serif)",
							fontWeight: 400,
							color: "var(--origami-accent, #818CF8)",
						}}
					>
						into shape.
					</em>
				</h1>
				<p
					style={{
						margin: 0,
						maxWidth: 560,
						fontSize: 17,
						lineHeight: 1.65,
						color: "var(--muted-foreground, #8E95A5)",
					}}
				>
					A complete, production-ready landing page from Origami — installable with one command, styled by tokens,
					animated without a single line of proprietary code.
				</p>
				<div id="ship" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", paddingTop: 8 }}>
					<HoldConfirm duration={1200} label="Hold to ship" confirmLabel="Shipped" />
					<code
						style={{
							fontSize: 12.5,
							padding: "10px 14px",
							borderRadius: 10,
							border: "1px solid var(--border, rgba(255,255,255,0.08))",
							background: "var(--card, #0B0D13)",
							fontVariantNumeric: "tabular-nums",
						}}
					>
						npx shadcn@latest add @origami/fold-starter
					</code>
				</div>
			</section>

			<section
				id="features"
				style={{
					display: "grid",
					gap: 18,
					gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
					padding: "0 clamp(20px, 6vw, 64px) clamp(64px, 10vw, 120px)",
					maxWidth: 1080,
				}}
			>
				<FoldCard
					eyebrow="Motion"
					title="Paper-fold interactions"
					body="Cards that fold toward the pointer with a specular sweep — motion/react only, no proprietary runtimes."
				/>
				<FoldCard
					eyebrow="Primitives"
					title="Accessible by default"
					body="Focus rings, keyboard holds and live regions ship inside the component, not as an afterthought."
				/>
				<FoldCard
					eyebrow="Tokens"
					title="Obsidian & Paper"
					body="Every surface reads design tokens — swap the theme preset and the whole page follows instantly."
				/>
			</section>

			<footer
				style={{
					marginTop: "auto",
					padding: "26px clamp(20px, 6vw, 64px)",
					borderTop: "1px solid var(--border, rgba(255,255,255,0.08))",
					display: "flex",
					justifyContent: "space-between",
					fontSize: 13,
					color: "var(--muted-foreground, #8E95A5)",
				}}
			>
				<span>Fold Starter — Origami Free (MIT)</span>
				<span>Paragon · Ethiopia</span>
			</footer>
		</main>
	)
}
