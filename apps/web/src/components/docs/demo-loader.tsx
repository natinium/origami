"use client"

import type { ComponentType } from "react"
import BayerDitherDemo from "@/components/demos/bayer-dither.demo"
import FoldCardDemo from "@/components/demos/fold-card.demo"
import FoldDialogDemo from "@/components/demos/fold-dialog.demo"
import FoldStarterDemo from "@/components/demos/fold-starter.demo"
import HoldConfirmDemo from "@/components/demos/hold-confirm.demo"
import PaperAuroraDemo from "@/components/demos/paper-aurora.demo"
import RibbedGlassDemo from "@/components/demos/ribbed-glass.demo"
import ShaderStageDemo from "@/components/demos/shader-stage.demo"
import { PRO_PAGE_DEMOS } from "@/pro-preview/pro-pages"

export type DemoProps = Record<string, number | string | boolean | undefined>

/**
 * Static import map — every item's demo is statically bound so the static
 * export can prerender /docs/[slug] and /preview/[slug] deterministically.
 * Free items ship committed demo modules; Pro LANDING PAGES come from the
 * generated (gitignored) @/pro-preview map — empty in public CI, full pages on
 * founder checkouts with private sources. Pro primitives stay null (poster).
 */
export const DEMOS: Record<string, ComponentType<DemoProps> | null> = {
	"fold-card": FoldCardDemo,
	"fold-dialog": FoldDialogDemo,
	"ribbed-glass": RibbedGlassDemo,
	"bayer-dither": BayerDitherDemo,
	"hold-confirm": HoldConfirmDemo,
	"paper-aurora": PaperAuroraDemo,
	"shader-stage": ShaderStageDemo,
	"fold-starter": FoldStarterDemo,
	"refraction-hero": null,
	"kinetic-scroll-story": null,
	...PRO_PAGE_DEMOS,
}

export function DemoRenderer({ name, props }: { name: string; props?: DemoProps }) {
	const Demo = DEMOS[name]
	if (!Demo) return null
	return <Demo {...(props ?? {})} />
}
