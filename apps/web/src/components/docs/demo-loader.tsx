"use client"

import type { ComponentType } from "react"
import BayerDitherDemo from "@/components/demos/bayer-dither.demo"
import CounterRollDemo from "@/components/demos/counter-roll.demo"
import FoldCardDemo from "@/components/demos/fold-card.demo"
import FoldDialogDemo from "@/components/demos/fold-dialog.demo"
import FoldStarterDemo from "@/components/demos/fold-starter.demo"
import FoldTabsDemo from "@/components/demos/fold-tabs.demo"
import HoldConfirmDemo from "@/components/demos/hold-confirm.demo"
import MagnificationDockDemo from "@/components/demos/magnification-dock.demo"
import MaskedRevealDemo from "@/components/demos/masked-reveal.demo"
import PaperAuroraDemo from "@/components/demos/paper-aurora.demo"
import PaperGrainDemo from "@/components/demos/paper-grain.demo"
import PlatinumMeshDemo from "@/components/demos/platinum-mesh.demo"
import RibbedGlassDemo from "@/components/demos/ribbed-glass.demo"
import ShaderStageDemo from "@/components/demos/shader-stage.demo"
import SplitCompareDemo from "@/components/demos/split-compare.demo"
import SpotlightCardDemo from "@/components/demos/spotlight-card.demo"
import { PRO_PAGE_DEMOS } from "@/pro-preview/pro-pages"

export type DemoProps = Record<string, number | string | boolean | undefined>

/**
 * Static import map — every item's demo is statically bound so the static
 * export can prerender /docs/[slug] and /preview/[slug] deterministically.
 * ALL 19 free items ship committed demo modules; the 12 pro items come from
 * the generated (gitignored) @/pro-preview map — empty in public CI, full
 * demos on founder checkouts with private sources (pro primitives fall back
 * to null → poster in CI only).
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
	// free primitives — every catalog item ships a real demo surface
	"counter-roll": CounterRollDemo,
	"fold-tabs": FoldTabsDemo,
	"magnification-dock": MagnificationDockDemo,
	"masked-reveal": MaskedRevealDemo,
	"paper-grain": PaperGrainDemo,
	"platinum-mesh": PlatinumMeshDemo,
	"split-compare": SplitCompareDemo,
	"spotlight-card": SpotlightCardDemo,
	// pro primitives fall back to null (poster) in public CI, where the
	// generated pro map is empty; founder checkouts spread real demos over these.
	"refraction-hero": null,
	"kinetic-scroll-story": null,
	...PRO_PAGE_DEMOS,
}

export function DemoRenderer({ name, props }: { name: string; props?: DemoProps }) {
	const Demo = DEMOS[name]
	if (!Demo) return null
	return <Demo {...(props ?? {})} />
}
