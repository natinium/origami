"use client"

import { type ReactNode, useCallback, useState } from "react"
import { SearchModal, useCmdK } from "@/components/docs/search"
import { ALL_ITEMS } from "@/lib/registry"

/**
 * Client wrapper hosting the ⌘K search modal around the server-rendered
 * landing page (static-export safe: modal is client-only).
 */
export function SiteClient({ children }: { children: ReactNode }) {
	const [open, setOpen] = useState(false)
	const openSearch = useCallback(() => setOpen(true), [])
	useCmdK(openSearch)

	const searchItems = ALL_ITEMS.map((i) => ({ name: i.slug, title: i.title, description: i.description, tier: i.tier }))

	return (
		<>
			{children}
			<SearchModal open={open} onClose={() => setOpen(false)} items={searchItems} />
		</>
	)
}
