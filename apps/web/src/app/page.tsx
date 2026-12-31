import { Bento } from "@/components/site/bento"
import { CustomizerBar } from "@/components/site/customizer"
import { Footer } from "@/components/site/footer"
import { Hero } from "@/components/site/hero"
import { Navbar } from "@/components/site/navbar"
import { Faq, Pricing } from "@/components/site/pricing"
import { Showreel, Workflow } from "@/components/site/workflow"
import { SiteClient } from "./site-client"

export default function Home() {
	return (
		<>
			<SiteClient>
				<Navbar />
			</SiteClient>
			<main className="flex-1">
				<Hero />
				<Workflow />
				<MetricsStrip />
				<Bento />
				<Showreel />
				<GalleryStrip />
				<CustomizerBar />
				<Pricing />
				<Faq />
			</main>
			<Footer />
		</>
	)
}

function MetricsStrip() {
	const metrics: Array<[string, string, string]> = [
		["≤6", "webgl pool cap", "chromium evicts at 16 — we never get close"],
		["2×", "primitive variants", "base ui + radix behind one contract"],
		["0", "auth databases", "license keys via polar, bearer via worker"],
		["1", "command install", "npx shadcn add @origami/…"],
	]
	return (
		<section className="border-b border-border" data-testid="metrics">
			<div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-px overflow-hidden px-5 py-14 md:grid-cols-4">
				{metrics.map(([big, label, sub]) => (
					<div key={label} className="grid gap-1 px-4 py-2">
						<span
							className="tabular text-4xl font-bold tracking-tighter"
							style={{ color: "var(--origami-accent-ink)" }}
						>
							{big}
						</span>
						<span className="font-mono text-xs tracking-[0.14em] uppercase">{label}</span>
						<span className="text-xs leading-relaxed text-muted-foreground">{sub}</span>
					</div>
				))}
			</div>
		</section>
	)
}

function GalleryStrip() {
	const categories: Array<[string, string]> = [
		["shaders", "Ribbed glass, bayer dither, paper aurora — WebGL that knows when to quit."],
		["motion", "Paper folds, magnetic hovers, scroll choreography without proprietary runtimes."],
		["primitives", "Accessible dialogs, hold-to-confirm, keyboard-first interactions."],
		["pages", "Complete landing pages — swap copy, keep the craft."],
	]
	return (
		<section className="border-b border-border" data-testid="gallery">
			<div className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-20">
				<h2 className="text-3xl font-bold tracking-tight">
					Built for{" "}
					<span className="font-display" style={{ color: "var(--origami-accent-ink)" }}>
						every layer
					</span>
				</h2>
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
					{categories.map(([name, body]) => (
						<div key={name} className="border-specular grid gap-2 rounded-xl bg-card p-5">
							<span
								className="font-mono text-xs tracking-[0.16em] uppercase"
								style={{ color: "var(--origami-accent-ink)" }}
							>
								{name}
							</span>
							<p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
						</div>
					))}
				</div>
			</div>
		</section>
	)
}
