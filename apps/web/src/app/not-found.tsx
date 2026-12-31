import Link from "next/link"
import { FoldMark } from "@/components/site/theme"

export default function NotFound() {
	return (
		<main className="grid min-h-screen place-items-center px-5" data-testid="not-found">
			<div className="grid justify-items-center gap-5 text-center">
				<FoldMark size={44} />
				<h1 className="text-6xl font-bold tracking-tighter">
					4
					<span className="font-display" style={{ color: "var(--origami-accent-ink)" }}>
						0
					</span>
					4
				</h1>
				<p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
					This page could not be found (static export). The fold you asked for isn&apos;t in the paper.
				</p>
				<div className="flex gap-3">
					<Link
						href="/"
						className="rounded-full px-5 py-2.5 text-sm font-semibold"
						style={{ background: "var(--origami-accent)", color: "#06070A" }}
					>
						Back home
					</Link>
					<Link
						href="/docs"
						className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-accent"
					>
						Browse docs
					</Link>
				</div>
			</div>
		</main>
	)
}
