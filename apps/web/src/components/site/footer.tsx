import Link from "next/link"
import { FoldMark } from "./theme"

export function Footer() {
	return (
		<footer className="mt-auto border-t border-border">
			<div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-12 sm:grid-cols-3">
				<div className="grid gap-3">
					<span className="inline-flex items-center gap-2 font-semibold tracking-tight">
						<FoldMark />
						Origami
					</span>
					<p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
						Studio-grade motion, shaders and accessible primitives — native to shadcn/ui. A flagship product of Paragon,
						Ethiopia.
					</p>
				</div>
				<div className="grid gap-2 text-sm">
					<span className="font-semibold">Product</span>
					<Link href="/docs" className="text-muted-foreground hover:text-foreground">
						Docs
					</Link>
					<Link href="/setup" className="text-muted-foreground hover:text-foreground">
						Setup
					</Link>
					<Link href="/docs#pricing" className="text-muted-foreground hover:text-foreground">
						Pro — $149 lifetime
					</Link>
					<a href="/r/free/registry.json" className="text-muted-foreground hover:text-foreground">
						Free registry index
					</a>
				</div>
				<div className="grid gap-2 text-sm">
					<span className="font-semibold">Resources</span>
					<a href="/llms.txt" className="text-muted-foreground hover:text-foreground">
						llms.txt
					</a>
					<a href="/llms-full.txt" className="text-muted-foreground hover:text-foreground">
						llms-full.txt
					</a>
					<a href="https://github.com/natinium/origami" className="text-muted-foreground hover:text-foreground">
						GitHub
					</a>
					<a href="https://ui.shadcn.com" className="text-muted-foreground hover:text-foreground">
						shadcn/ui
					</a>
				</div>
			</div>
			<div className="border-t border-border">
				<div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 text-xs text-muted-foreground">
					<span>© 2026 Natnael Mesele (Paragon). Free registry under MIT.</span>
					<span className="tabular font-mono">Obsidian Fold · Archival Paper</span>
				</div>
			</div>
		</footer>
	)
}
