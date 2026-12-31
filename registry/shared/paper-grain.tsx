/**
 * Orgami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://orgami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * <PaperGrain> — tactile architectural surface overlay.
 *
 * BAKED static noise: the SVG feTurbulence filter runs once when the browser
 * rasterizes the data-URI background — there is NO live/animated <feTurbulence>
 * filter anywhere (live turbulence filters pin the main thread). Blends via
 * mix-blend-mode over whatever it overlays. Props: opacity, paper warmth,
 * blend mode, grain scale. Pure CSS/SVG — zero JS per frame, honors dark/light
 * polarity through blend choice.
 */
export type PaperGrainWarmth = "cool" | "neutral" | "warm"

export interface PaperGrainProps {
        /** grain strength, 0–1 (default 0.35) */
        opacity?: number
        /** paper temperature tint layered under the grain */
        warmth?: PaperGrainWarmth
        /** blend mode for the grain layer (screen on dark, multiply on light) */
        blend?: "screen" | "multiply" | "overlay" | "soft-light"
        /** grain cell size in px (default 180 — finer = smaller) */
        scale?: number
        /** position within the host; absolute requires a positioned parent */
        position?: "absolute" | "fixed"
        /** render as a standalone surface (fills itself) instead of an overlay */
        surface?: boolean
        children?: React.ReactNode
        className?: string
        style?: React.CSSProperties
        "data-testid"?: string
}

const NOISE_SVG = (scale: number): string => {
        const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${scale}' height='${scale}'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch' seed='7'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23g)'/></svg>`
        return `url("data:image/svg+xml,${svg}")`
}

const WARMTH_TINT: Record<PaperGrainWarmth, string> = {
        cool: "color-mix(in oklab, oklch(0.75 0.03 230) 14%, transparent)",
        neutral: "transparent",
        warm: "color-mix(in oklab, #E84D24 7%, transparent)",
}

export function PaperGrain({
        opacity = 0.35,
        warmth = "neutral",
        blend = "soft-light",
        scale = 180,
        position = "absolute",
        surface = false,
        className,
        style,
        ...rest
}: PaperGrainProps) {
        const overlay: React.CSSProperties = {
                position,
                inset: 0,
                pointerEvents: "none",
                backgroundImage: NOISE_SVG(scale),
                backgroundSize: `${scale}px ${scale}px`,
                opacity,
                mixBlendMode: blend,
        }
        return (
                <div
                        className={className}
                        aria-hidden="true"
                        data-testid={rest["data-testid"] ?? "orgami-paper-grain"}
                        style={
                                surface
                                        ? {
                                                        position: "relative",
                                                        overflow: "hidden",
                                                        backgroundColor: "var(--card, #0B0D13)",
                                                        color: "var(--foreground, #FAFAFA)",
                                                        ...style,
                                                }
                                        : style
                        }
                >
                        {/* warmth tint sits under the grain so paper feels heated, not dirty */}
                        <div
                                style={{
                                        position: "absolute",
                                        inset: 0,
                                        pointerEvents: "none",
                                        background: WARMTH_TINT[warmth],
                                }}
                        />
                        {surface ? null : <div style={overlay} />}
                        {surface ? <div style={{ ...overlay, position: "absolute" }} /> : null}
                </div>
        )
}
