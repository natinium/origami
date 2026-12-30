"use client"

import { DemoRenderer } from "@/components/docs/demo-loader"

/** Clean full-viewport preview surface used by Class 3 iframe embeds + Playwright audits. */
export function PreviewClient({ slug }: { slug: string }) {
	return (
		<div className="min-h-screen" data-testid="preview-surface" data-slug={slug}>
			<DemoRenderer name={slug} />
		</div>
	)
}
