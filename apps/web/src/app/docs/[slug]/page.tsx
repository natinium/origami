import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Footer } from "@/components/site/footer"
import { Navbar } from "@/components/site/navbar"
import { allSlugs, getItem } from "@/lib/registry"
import { DocDetail } from "./doc-detail"

export const dynamicParams = false

export function generateStaticParams() {
	return allSlugs().map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
	const { slug } = await params
	const item = getItem(slug)
	if (!item) return { title: "Not found" }
	return {
		title: item.title,
		description: item.description,
	}
}

export default async function DocPage({ params }: { params: Promise<{ slug: string }> }) {
	const { slug } = await params
	const item = getItem(slug)
	if (!item) notFound()
	return (
		<>
			<Navbar />
			<main className="flex-1">
				<DocDetail slug={slug} />
			</main>
			<Footer />
		</>
	)
}
