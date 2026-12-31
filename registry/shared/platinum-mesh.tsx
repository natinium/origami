/**
 * Orgami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://orgami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * <PlatinumMesh> — ambient smooth liquid-mesh backdrop.
 *
 * @paper-design/shaders-react Voronoi (soft liquid-cell mesh, distinct from
 * PaperAurora's MeshGradient) mounted inside Orgami's <ShaderStage> pool, so
 * the WebGL context only exists while in view AND holding a pool slot.
 * Strictly token-aware: default colors derive from the live CSS theme vars
 * (Light "Archival Paper" and Dark "Obsidian" polarity both read naturally).
 * speed={0} freezes the shader frame; prefers-reduced-motion renders the
 * static poster (same behavior as speed={0}).
 */
import { Voronoi } from "@paper-design/shaders-react"
import { useEffect, useState } from "react"
import { ShaderPoster, ShaderStage } from "./shader-stage"

export interface PlatinumMeshProps {
        /** animation speed; 0 freezes a frame (stops the rAF loop) */
        speed?: number
        /** shader colors; defaults derive from CSS theme variables at mount */
        colors?: string[]
        /** cell scale of the liquid mesh (lower = larger cells) */
        scale?: number
        className?: string
        style?: React.CSSProperties
        "data-testid"?: string
}

function useReducedMotionLive(): boolean {
        const [reduced, setReduced] = useState(false)
        useEffect(() => {
                const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
                const update = () => setReduced(mq.matches)
                update()
                mq.addEventListener("change", update)
                return () => mq.removeEventListener("change", update)
        }, [])
        return reduced
}

export function PlatinumMesh({ speed = 0.9, colors, scale = 0.8, className, style, ...rest }: PlatinumMeshProps) {
        const reduced = useReducedMotionLive()
        // Read theme tokens at mount (shaders need concrete colors, not var() refs).
        const [themeColors, setThemeColors] = useState<string[] | null>(null)
        useEffect(() => {
                if (colors) return
                const cs = getComputedStyle(document.body)
                const read = (name: string, fallback: string) => (cs.getPropertyValue(name).trim() || fallback).slice(0, 40)
                const accent = read("--orgami-accent", "#818CF8")
                const bg = read("--background", "#06070A")
                const card = read("--card", "#0B0D13")
                const fg = read("--foreground", "#FAFAFA")
                setThemeColors([fg, bg, accent, card, bg])
        }, [colors])
        const resolved = colors ?? themeColors ?? ["#FAFAFA", "#06070A", "#818CF8", "#0B0D13", "#06070A"]
        const effectiveSpeed = reduced ? 0 : speed

        return (
                <ShaderStage
                        className={className}
                        style={{
                                overflow: "hidden",
                                borderRadius: 16,
                                border: "1px solid var(--border, rgba(255,255,255,0.08))",
                                ...style,
                        }}
                        {...rest}
                >
                        {({ active }) =>
                                active && effectiveSpeed > 0 ? (
                                        <Voronoi
                                                colors={resolved}
                                                scale={scale}
                                                speed={effectiveSpeed}
                                                style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
                                        />
                                ) : (
                                        <>
                                                <div
                                                        aria-hidden="true"
                                                        style={{
                                                                position: "absolute",
                                                                inset: 0,
                                                                background:
                                                                        "radial-gradient(120% 90% at 20% 15%, color-mix(in oklab, var(--orgami-accent, #818CF8) 26%, var(--card, #0B0D13)), transparent 55%), radial-gradient(90% 120% at 85% 80%, color-mix(in oklab, var(--orgami-accent-ring, #38BDF8) 20%, var(--card, #0B0D13)), transparent 60%), var(--card, #0B0D13)",
                                                        }}
                                                />
                                                <ShaderPoster label="platinum-mesh — webgl slot budgeted" />
                                        </>
                                )
                        }
                </ShaderStage>
        )
}
