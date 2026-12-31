---

name: "orgami"
description: "Compose Orgami motion components, WebGL shaders and dual-variant primitives — including Pro landing pages — following the ShaderStage pool, reduced-motion and license rules."
---

# Orgami Agent Skill

Orgami is a shadcn-native registry of studio-grade React motion components, WebGL shader wrappers and accessible primitives (Base UI + Radix dual variants). Free tier is MIT; Pro ($149 lifetime) is Bearer-gated.

## Catalog

| Item                            | Tier | Class | Install                                                  |
| ------------------------------- | ---- | ----- | -------------------------------------------------------- |
| Atelier Studio — Landing Page   | pro  | 3     | `npx shadcn@latest add @orgami-pro/atelier-studio`       |
| Bayer Dither                    | free | 1     | `npx shadcn@latest add @orgami/bayer-dither`             |
| Counter Roll                    | free | 1     | `npx shadcn@latest add @orgami/counter-roll`             |
| Fold Card                       | free | 1     | `npx shadcn@latest add @orgami/fold-card`                |
| Fold Dialog (Base UI)           | free | 2     | `npx shadcn@latest add @orgami/fold-dialog`              |
| Fold Dialog (Radix)             | free | 2     | `npx shadcn@latest add @orgami/fold-dialog`              |
| Fold Starter — Landing Page     | free | 3     | `npx shadcn@latest add @orgami/fold-starter`             |
| Fold Tabs (Base UI)             | free | 2     | `npx shadcn@latest add @orgami/fold-tabs`                |
| Fold Tabs (Radix)               | free | 2     | `npx shadcn@latest add @orgami/fold-tabs`                |
| Foundry CLI — Landing Page      | pro  | 3     | `npx shadcn@latest add @orgami-pro/foundry-cli`          |
| Hold to Confirm                 | free | 1     | `npx shadcn@latest add @orgami/hold-confirm`             |
| Kanso Dev — Landing Page        | pro  | 3     | `npx shadcn@latest add @orgami-pro/kanso-dev`            |
| Kinetic Scroll Story            | pro  | 1     | `npx shadcn@latest add @orgami-pro/kinetic-scroll-story` |
| Lumina AI — Landing Page        | pro  | 3     | `npx shadcn@latest add @orgami-pro/lumina-ai`            |
| Magnification Dock (Base UI)    | free | 2     | `npx shadcn@latest add @orgami/magnification-dock`       |
| Magnification Dock (Radix)      | free | 2     | `npx shadcn@latest add @orgami/magnification-dock`       |
| Masked Reveal                   | free | 1     | `npx shadcn@latest add @orgami/masked-reveal`            |
| Meridian Fintech — Landing Page | pro  | 3     | `npx shadcn@latest add @orgami-pro/meridian-fintech`     |
| Orbit Changelog — Landing Page  | pro  | 3     | `npx shadcn@latest add @orgami-pro/orbit-changelog`      |
| Paper Aurora                    | free | 1     | `npx shadcn@latest add @orgami/paper-aurora`             |
| Paper Grain                     | free | 1     | `npx shadcn@latest add @orgami/paper-grain`              |
| Platinum Mesh                   | free | 1     | `npx shadcn@latest add @orgami/platinum-mesh`            |
| Pulse Launch — Landing Page     | pro  | 3     | `npx shadcn@latest add @orgami-pro/pulse-launch`         |
| Refraction Hero                 | pro  | 1     | `npx shadcn@latest add @orgami-pro/refraction-hero`      |
| Ribbed Glass                    | free | 1     | `npx shadcn@latest add @orgami/ribbed-glass`             |
| Sable Commerce — Landing Page   | pro  | 3     | `npx shadcn@latest add @orgami-pro/sable-commerce`       |
| Shader Stage                    | free | 1     | `npx shadcn@latest add @orgami/shader-stage`             |
| Split Compare                   | free | 1     | `npx shadcn@latest add @orgami/split-compare`            |
| Spotlight Card                  | free | 1     | `npx shadcn@latest add @orgami/spotlight-card`           |
| Terra Topography — Landing Page | pro  | 3     | `npx shadcn@latest add @orgami-pro/terra-topography`     |
| Veritas Trust — Landing Page    | pro  | 3     | `npx shadcn@latest add @orgami-pro/veritas-trust`        |

## Motion & shader rules (non-negotiable)

1. Free tier imports: motion/react (LazyMotion) ONLY — zero GSAP, zero lenis.
2. GSAP appears only in Pro items, always inside useGSAP() with gsap.context revert.
3. Lenis MUST be created with autoRaf:false and driven by gsap.ticker.add (single loop).
4. Every live WebGL shader mounts inside <ShaderStage> (pool: ≤6 desktop / ≤3 mobile).
5. speed={0} freezes a shader frame; prefers-reduced-motion renders posters/statics.
6. Colors read CSS theme tokens (var(--card), var(--orgami-accent)…) — never hardcoded hex for surfaces.
7. Class 2 items exist as base (@base-ui/react) and radix (radix-ui) variants with IDENTICAL exported signatures, gated by registry/contracts/*-contract.ts.
8. Pro landing pages: self-contained blocks, 5–7 sections, zero horizontal overflow at 390/768/1440, light+dark polarity, installable via @orgami-pro/<slug> and standalone templates.

## Theme engine

Presets: obsidian (dark default), paper (light), sapphire (dark), glacier (light). Accents: sapphire #818CF8, vermilion #E84D24, platinum. Live command:

npx shadcn@latest add "https://orgami.paragon.et/r/theme.json?preset=sapphire&accent=vermilion&radius=0.5"

## Previewing

- Free docs: https://orgami.paragon.et/docs/<slug>
- Isolated compiled previews (incl. Pro landing pages): https://orgami.paragon.et/preview/<slug>
