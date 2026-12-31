/**
 * Orgami Free — MIT License
 * Copyright (c) 2026 Natnael Mesele (Paragon). https://orgami.paragon.et
 * Free to use, modify and redistribute. No GSAP. No Commons-Clause code.
 */
"use client"

/**
 * <CounterRoll> — tabular-nums metric counter that rolls up when in view.
 *
 * Pure motion/react: `animate()` tweens 0 → value on first viewport entry
 * (once), writing through a ref so there is one text node, no re-render
 * storm. Digits stay monospaced via font-variant-numeric: tabular-nums so
 * metrics rows never jitter. prefers-reduced-motion renders the final value
 * instantly. Used by metrics strips, pricing slabs and telemetry bentos.
 */
import { animate } from "motion/react"
import { useEffect, useRef, useState } from "react"

export interface CounterRollProps {
        /** target value */
        value: number
        /** seconds to count up (default 1.4) */
        duration?: number
        /** fraction digits to render (default 0) */
        decimals?: number
        prefix?: string
        suffix?: string
        /** start from this value instead of 0 (default 0) */
        from?: number
        /** render tag (default "span") */
        as?: "span" | "div" | "p"
        className?: string
        style?: React.CSSProperties
        "data-testid"?: string
}

export function CounterRoll({
        value,
        duration = 1.4,
        decimals = 0,
        prefix = "",
        suffix = "",
        from = 0,
        as = "span",
        className,
        style,
        ...rest
}: CounterRollProps) {
        const Tag = as as "span"
        const ref = useRef<HTMLSpanElement | null>(null)
        const started = useRef(false)
        const [display, setDisplay] = useState(() => format(from, decimals))
        const [reduced, setReduced] = useState(false)

        useEffect(() => {
                const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
                const update = () => setReduced(mq.matches)
                update()
                mq.addEventListener("change", update)
                return () => mq.removeEventListener("change", update)
        }, [])

        useEffect(() => {
                const el = ref.current
                if (!el) return
                if (reduced) {
                        setDisplay(format(value, decimals))
                        return
                }
                const io = new IntersectionObserver(
                        (entries) => {
                                if (!entries[0]?.isIntersecting || started.current) return
                                started.current = true
                                const controls = animate(from, value, {
                                        duration,
                                        ease: [0.16, 1, 0.3, 1],
                                        onUpdate: (v) => setDisplay(format(v, decimals)),
                                })
                                return () => controls.stop()
                        },
                        { threshold: 0.4 },
                )
                io.observe(el)
                return () => io.disconnect()
        }, [value, from, duration, decimals, reduced])

        return (
                <Tag
                        ref={ref}
                        className={className}
                        style={{ fontVariantNumeric: "tabular-nums", fontFeatureSettings: '"tnum"', ...style }}
                        data-testid={rest["data-testid"] ?? "orgami-counter-roll"}
                >
                        {prefix}
                        {display}
                        {suffix}
                </Tag>
        )
}

function format(v: number, decimals: number): string {
        if (decimals <= 0) return Math.round(v).toLocaleString("en-US")
        return v.toFixed(decimals)
}
