import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { allSlugs, getItem } from "@/lib/registry"
import { PreviewClient } from "./preview-client"

export const dynamicParams = false

export function generateStaticParams() {
	return allSlugs().map((slug) => ({ slug }))
}

export const metadata: Metadata = {
	title: "Preview",
	robots: { index: false, follow: false },
}

export default async function PreviewPage({ params }: { params: Promise<{ slug: string }> }) {
	const { slug } = await params
	const item = getItem(slug)
	if (!item?.hasDemo) notFound()
	return <PreviewClient slug={slug} />
}
