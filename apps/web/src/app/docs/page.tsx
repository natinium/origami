import type { Metadata } from "next"
import Link from "next/link"
import { Footer } from "@/components/site/footer"
import { Navbar } from "@/components/site/navbar"
import { CatalogClient } from "./catalog-client"

export const metadata: Metadata = {
	title: "Docs — component catalog",
	description: "Searchable catalog of every Origami component, shader and primitive — free and pro.",
}

export default function DocsPage() {
	return (
		<>
			<Navbar />
			<main className="flex-1">
				<div className="mx-auto w-full max-w-6xl px-5 pt-14 pb-24">
					<header className="grid gap-3 pb-10">
						<h1 className="text-4xl font-bold tracking-tight md:text-5xl">
							The{" "}
							<span className="font-display" style={{ color: "var(--origami-accent-ink)" }}>
								catalog
							</span>
						</h1>
						<p className="max-w-xl text-muted-foreground">
							Every item is a real shadcn registry entry. Free installs without auth; Pro requires your license key.
						</p>
					</header>
					<CatalogClient />
					<section
						id="pricing"
						className="border-specular mt-16 grid gap-4 rounded-2xl bg-card p-6 sm:grid-cols-2"
						data-testid="docs-pricing-teaser"
					>
						<div>
							<h2 className="text-xl font-semibold tracking-tight">Free — MIT</h2>
							<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
								Every item marked <span className="font-mono text-xs">FREE</span> installs without auth at{" "}
								<code className="font-mono">/r/free/…</code>.
							</p>
						</div>
						<div>
							<h2 className="text-xl font-semibold tracking-tight">Pro — $149 lifetime</h2>
							<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
								Pro items ship through the Bearer-gated Worker registry. See the{" "}
								<Link href="/setup" className="underline decoration-dotted">
									setup guide
								</Link>{" "}
								for license configuration.
							</p>
						</div>
					</section>
				</div>
			</main>
			<Footer />
		</>
	)
}
