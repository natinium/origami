"use client"

import { useState } from "react"
import { PolarCheckoutButton } from "./polar-cta"

export function Pricing() {
	const [annualNote] = useState("Lifetime — pay once, keep everything forever.")

	return (
		<section className="border-b border-border" id="pricing" data-testid="pricing">
			<div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-24 md:grid-cols-2">
				<div className="border-specular grid content-start gap-5 rounded-2xl bg-card p-7">
					<div className="grid gap-1">
						<span className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">Free</span>
						<span className="text-4xl font-bold tracking-tight">$0</span>
						<span className="text-sm text-muted-foreground">MIT licensed. Yours forever, no strings.</span>
					</div>
					<ul className="grid gap-2.5 text-sm leading-relaxed text-muted-foreground">
						<Feat>Handcrafted atomic blocks & WebGL shaders</Feat>
						<Feat>Interactive Base UI + Radix primitives</Feat>
						<Feat>1 starter landing page (fold-starter)</Feat>
						<Feat>Public registry — no auth, no account</Feat>
						<Feat>Live-tweakable docs playground</Feat>
					</ul>
					<a
						href="/docs"
						className="mt-2 inline-flex items-center justify-center rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-accent"
					>
						Start installing
					</a>
				</div>

				<div
					className="relative grid content-start gap-5 rounded-2xl p-7"
					style={{
						border: "1px solid color-mix(in oklab, var(--origami-accent) 45%, var(--border))",
						background: "color-mix(in oklab, var(--origami-accent) 6%, var(--card))",
					}}
				>
					<span
						className="absolute -top-3 right-6 rounded-full px-3 py-1 font-mono text-[10px] tracking-wider uppercase"
						style={{ background: "var(--origami-accent)", color: "#06070A" }}
					>
						pro
					</span>
					<div className="grid gap-1">
						<span className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">Pro</span>
						<span className="text-4xl font-bold tracking-tight">
							$149 <span className="text-sm font-medium text-muted-foreground">/ lifetime</span>
						</span>
						<span className="text-sm text-muted-foreground">{annualNote}</span>
					</div>
					<ul className="grid gap-2.5 text-sm leading-relaxed text-muted-foreground">
						<Feat>Pro multi-section shader blocks</Feat>
						<Feat>GSAP scroll choreography (licensed via npm)</Feat>
						<Feat>10 full Next.js landing pages</Feat>
						<Feat>Private Bearer-gated registry + MCP access</Feat>
						<Feat>Polar customer portal: license keys, .zip, invoices</Feat>
						<Feat>1 dev seat · unlimited personal & client sites</Feat>
					</ul>
					<div className="mt-2">
						<PolarCheckoutButton />
					</div>
				</div>
			</div>
		</section>
	)
}

function Feat({ children }: { children: React.ReactNode }) {
	return (
		<li className="flex items-start gap-2.5">
			<svg
				width="14"
				height="14"
				viewBox="0 0 24 24"
				fill="none"
				aria-hidden="true"
				className="mt-0.5 shrink-0"
				style={{ color: "var(--origami-accent-ink)" }}
			>
				<path
					d="M5 12.5l4.5 4.5L19 7.5"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</svg>
			{children}
		</li>
	)
}

const FAQ_ITEMS: Array<[string, string]> = [
	[
		"What exactly do I get with Pro?",
		"A lifetime license for one developer: the private Bearer-gated registry (/r/pro/*), 10 full Next.js landing pages, Pro shader + GSAP scroll blocks, the Polar customer portal for license keys, .zip downloads and invoices — plus private repo access to the Pro templates.",
	],
	[
		"Is the free tier really MIT?",
		"Yes — every Free item ships under MIT with the license header in the source. No attribution required, no Commons-Clause strings attached. Pro sources are commercial and delivered privately; they never live in the public registry.",
	],
	[
		"Why Base UI and Radix?",
		"Origami authors primitives twice against one verified contract: @base-ui/react is the primary style (origami-base), radix-ui the secondary (origami-radix). The contract typecheck fails CI if the two variants ever drift, so your call sites never change.",
	],
	[
		"How does the WebGL budget work?",
		"Chromium silently evicts WebGL contexts past 16 — galleries of unwrapped shaders go permanently black. Every Origami shader mounts inside <ShaderStage>: a global pool (≤6 desktop / 3 mobile), IntersectionObserver gating, hard dispose() on exit and CSS posters off-budget.",
	],
	[
		"Do I need an account to install?",
		"Never for Free. Pro installs use your ORIGAMI- license key from the Polar portal as a Bearer token in components.json — no username, no password, no user database on our side.",
	],
	[
		"Can I use components in client work?",
		"Free: MIT, including client projects. Pro: one developer seat with unlimited personal and client sites — you just can't resell the components themselves as a competing template pack.",
	],
]

export function Faq() {
	const [open, setOpen] = useState<number | null>(0)
	return (
		<section className="border-b border-border" id="faq" data-testid="faq">
			<div className="mx-auto grid w-full max-w-3xl gap-8 px-5 py-24">
				<h2 className="text-3xl font-bold tracking-tight">FAQ</h2>
				<div className="grid gap-2">
					{FAQ_ITEMS.map(([q, a], i) => (
						<div key={q} className="border-specular rounded-xl bg-card">
							<button
								type="button"
								onClick={() => setOpen(open === i ? null : i)}
								aria-expanded={open === i}
								className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold"
								data-testid={`faq-q-${i}`}
							>
								{q}
								<span aria-hidden="true" className="font-mono text-muted-foreground">
									{open === i ? "–" : "+"}
								</span>
							</button>
							{open === i ? <p className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground">{a}</p> : null}
						</div>
					))}
				</div>
			</div>
		</section>
	)
}
