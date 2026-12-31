---

name: "origami"
description: "Compose Origami motion components, WebGL shaders and dual-variant primitives — including Pro landing pages — following the ShaderStage pool, reduced-motion and license rules."
---

# Origami Agent Skill

Origami is a shadcn-native registry of studio-grade React motion components, WebGL shader wrappers and accessible primitives (Base UI + Radix dual variants). Free tier is MIT; Pro ($149 lifetime) is Bearer-gated.

## Catalog

| Item                            | Tier | Class | Install                                                   |
| ------------------------------- | ---- | ----- | --------------------------------------------------------- |
| Atelier Studio — Landing Page   | pro  | 3     | `npx shadcn@latest add @origami-pro/atelier-studio`       |
| Bayer Dither                    | free | 1     | `npx shadcn@latest add @origami/bayer-dither`             |
| Counter Roll                    | free | 1     | `npx shadcn@latest add @origami/counter-roll`             |
| Fold Card                       | free | 1     | `npx shadcn@latest add @origami/fold-card`                |
| Fold Dialog (Base UI)           | free | 2     | `npx shadcn@latest add @origami/fold-dialog`              |
| Fold Dialog (Radix)             | free | 2     | `npx shadcn@latest add @origami/fold-dialog`              |
| Fold Starter — Landing Page     | free | 3     | `npx shadcn@latest add @origami/fold-starter`             |
| Fold Tabs (Base UI)             | free | 2     | `npx shadcn@latest add @origami/fold-tabs`                |
| Fold Tabs (Radix)               | free | 2     | `npx shadcn@latest add @origami/fold-tabs`                |
| Foundry CLI — Landing Page      | pro  | 3     | `npx shadcn@latest add @origami-pro/foundry-cli`          |
| Hold to Confirm                 | free | 1     | `npx shadcn@latest add @origami/hold-confirm`             |
| Kanso Dev — Landing Page        | pro  | 3     | `npx shadcn@latest add @origami-pro/kanso-dev`            |
| Kinetic Scroll Story            | pro  | 1     | `npx shadcn@latest add @origami-pro/kinetic-scroll-story` |
| Lumina AI — Landing Page        | pro  | 3     | `npx shadcn@latest add @origami-pro/lumina-ai`            |
| Magnification Dock (Base UI)    | free | 2     | `npx shadcn@latest add @origami/magnification-dock`       |
| Magnification Dock (Radix)      | free | 2     | `npx shadcn@latest add @origami/magnification-dock`       |
| Masked Reveal                   | free | 1     | `npx shadcn@latest add @origami/masked-reveal`            |
| Meridian Fintech — Landing Page | pro  | 3     | `npx shadcn@latest add @origami-pro/meridian-fintech`     |
| Orbit Changelog — Landing Page  | pro  | 3     | `npx shadcn@latest add @origami-pro/orbit-changelog`      |
| Paper Aurora                    | free | 1     | `npx shadcn@latest add @origami/paper-aurora`             |
| Paper Grain                     | free | 1     | `npx shadcn@latest add @origami/paper-grain`              |
| Platinum Mesh                   | free | 1     | `npx shadcn@latest add @origami/platinum-mesh`            |
| Pulse Launch — Landing Page     | pro  | 3     | `npx shadcn@latest add @origami-pro/pulse-launch`         |
| Refraction Hero                 | pro  | 1     | `npx shadcn@latest add @origami-pro/refraction-hero`      |
| Ribbed Glass                    | free | 1     | `npx shadcn@latest add @origami/ribbed-glass`             |
| Sable Commerce — Landing Page   | pro  | 3     | `npx shadcn@latest add @origami-pro/sable-commerce`       |
| Shader Stage                    | free | 1     | `npx shadcn@latest add @origami/shader-stage`             |
| Split Compare                   | free | 1     | `npx shadcn@latest add @origami/split-compare`            |
| Spotlight Card                  | free | 1     | `npx shadcn@latest add @origami/spotlight-card`           |
| Terra Topography — Landing Page | pro  | 3     | `npx shadcn@latest add @origami-pro/terra-topography`     |
| Veritas Trust — Landing Page    | pro  | 3     | `npx shadcn@latest add @origami-pro/veritas-trust`        |

## Motion & shader rules (non-negotiable)

1. Free tier imports: motion/react (LazyMotion) ONLY — zero GSAP, zero lenis.
2. GSAP appears only in Pro items, always inside useGSAP() with gsap.context revert.
3. Lenis MUST be created with autoRaf:false and driven by gsap.ticker.add (single loop).
4. Every live WebGL shader mounts inside <ShaderStage> (pool: ≤6 desktop / ≤3 mobile).
5. speed={0} freezes a shader frame; prefers-reduced-motion renders posters/statics.
6. Colors read CSS theme tokens (var(--card), var(--origami-accent)…) — never hardcoded hex for surfaces.
7. Class 2 items exist as base (@base-ui/react) and radix (radix-ui) variants with IDENTICAL exported signatures, gated by registry/contracts/*-contract.ts.
8. Pro landing pages: self-contained blocks, 5–7 sections, zero horizontal overflow at 390/768/1440, light+dark polarity, installable via @origami-pro/<slug> and standalone templates.

## Theme engine

Presets: obsidian (dark default), paper (light), sapphire (dark), glacier (light). Accents: sapphire #818CF8, vermilion #E84D24, platinum. Live command:

npx shadcn@latest add "https://origami.paragon.et/r/theme.json?preset=sapphire&accent=vermilion&radius=0.5"

## Previewing

- Free docs: https://origami.paragon.et/docs/<slug>
- Isolated compiled previews (incl. Pro landing pages): https://origami.paragon.et/preview/<slug>
