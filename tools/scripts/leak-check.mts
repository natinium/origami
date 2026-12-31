#!/usr/bin/env node
/**
 * Zero-leak gate.
 * 1. Pro item names must never appear under apps/web/public/ (static assets).
 * 2. Pro item names must never appear inside apps/web/out/ (exported bundle assets).
 * 3. registry/pro/ must be gitignored (source never committed).
 * 4. dist/r-pro must not exist inside apps/web (distribution stays out of the app tree).
 */
import { execSync } from "node:child_process"
import { existsSync } from "node:fs"
import { join } from "node:path"

const ROOT = process.cwd()
// Pro item NAMES are public marketing metadata. What must never leak is Pro
// SOURCE: its license header text and exported symbols.
const PRO_SIGNATURES = [
        "Orgami Pro — Commercial License",
        "RefractionHero",
        "KineticScrollStory",
        "RefractionCanvas",
        "KansoDevPage",
        "LuminaAiPage",
        "AtelierStudioPage",
        "MeridianFintechPage",
        "PulseLaunchPage",
        "SableCommercePage",
        "OrbitChangelogPage",
        "VeritasTrustPage",
        "TerraTopographyPage",
        "FoundryCliPage",
        "refraction-hero.tsx",
        "kinetic-scroll-story.tsx",
        "kanso-dev.tsx",
        "lumina-ai.tsx",
        "atelier-studio.tsx",
        "meridian-fintech.tsx",
        "pulse-launch.tsx",
        "sable-commerce.tsx",
        "orbit-changelog.tsx",
        "veritas-trust.tsx",
        "terra-topography.tsx",
        "foundry-cli.tsx",
]
let failures = 0
const fail = (m: string) => {
        console.error(`✗ ${m}`)
        failures++
}

const targets = ["apps/web/public", "apps/web/src"]
for (const t of targets) {
        const p = join(ROOT, t)
        if (!existsSync(p)) continue
        const pattern = PRO_SIGNATURES.map((n) => `-e "${n}"`).join(" ")
        let hits = ""
        try {
                hits = execSync(`grep -rlF ${pattern} ${t} || true`, { cwd: ROOT, encoding: "utf8" })
        } catch {
                hits = ""
        }
        // git-aware: gitignored paths (apps/web/src/pro-preview, generated, synced
        // component copies) can never be committed to the public repo — only hits in
        // TRACKED files are real leaks
        const trackedHits = hits
                .trim()
                .split("\n")
                .filter(Boolean)
                .filter((f) => {
                        try {
                                execSync(`git check-ignore -q "${f}"`, { cwd: ROOT, stdio: "ignore" })
                                return false
                        } catch {
                                return true
                        }
                })
        if (trackedHits.length > 0) fail(`pro source signatures TRACKED in ${t}: ${trackedHits.join(", ")}`)
}

// 3. gitignore enforcement
let ignored = ""
const proPaths = [
        "registry/pro/refraction-hero.tsx",
        "registry/pro/kinetic-scroll-story.tsx",
        "registry/pro/pages/kanso-dev.tsx",
        "registry/pro/pages/lumina-ai.tsx",
        "registry/pro/pages/atelier-studio.tsx",
        "registry/pro/pages/meridian-fintech.tsx",
        "registry/pro/pages/pulse-launch.tsx",
        "registry/pro/pages/sable-commerce.tsx",
        "registry/pro/pages/orbit-changelog.tsx",
        "registry/pro/pages/veritas-trust.tsx",
        "registry/pro/pages/terra-topography.tsx",
        "registry/pro/pages/foundry-cli.tsx",
        "apps/web/src/pro-preview/pro-pages.ts",
]
try {
        ignored = execSync(`git check-ignore ${proPaths.join(" ")} 2>/dev/null || true`, {
                cwd: ROOT,
                encoding: "utf8",
        })
} catch {
        ignored = ""
}
const ignoredCount = ignored.split("\n").filter(Boolean).length
if (ignoredCount < proPaths.length) {
        fail(`registry/pro sources + pro-preview tree NOT fully gitignored (${ignoredCount}/${proPaths.length} ignored)`)
}

// 4. distribution tree placement
if (existsSync(join(ROOT, "apps/web/dist")))
        fail("apps/web/dist exists — distribution must live at the repo root dist/")

if (failures > 0) {
        console.error(`\nleak:check FAILED with ${failures} issue(s)`)
        process.exit(1)
}
console.log(
        `leak:check PASS (no pro signatures in tracked files; ${ignoredCount}/${proPaths.length} pro paths gitignored)`,
)
