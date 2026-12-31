<div align="center">

# ▲▽ Origami

**Studio-grade React / Next.js motion components, WebGL shaders, accessible UI
primitives and production-ready landing pages — native to [shadcn/ui](https://ui.shadcn.com).**

A flagship product of **Paragon** (Ethiopia) — live at [origami.paragon.et](https://origami.paragon.et)

[![CI](https://github.com/natinium/origami/actions/workflows/ci.yml/badge.svg)](https://github.com/natinium/origami/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/Registry_Free-MIT-818CF8)](LICENSE)
[![Pro](https://img.shields.io/badge/Pro-%24149%20lifetime-E84D24)](https://origami.paragon.et/pricing)
[![pnpm](https://img.shields.io/badge/pnpm-12-FA6250)](https://pnpm.io)
[![Cloudflare](https://img.shields.io/badge/Workers-Static%20Assets%20%2B%20KV-F38020)](https://developers.cloudflare.com/workers/)

</div>

---

## Positioning

Origami is **not another copy-paste animation list**. Every item ships as a real
shadcn registry entry with dual primitive variants (`@base-ui/react` primary,
`radix-ui` secondary), a live-tweakable playground, and a theme engine that emits
real `registry:theme` JSON. Free items are MIT. Pro ($149 lifetime) unlocks
multi-section shader blocks, GSAP scroll choreography, 10 full landing pages and
the private Bearer-authenticated registry — with **zero custom auth database**.

- **Dark mode — "Obsidian Fold"** (default): matte obsidian `#06070A`, bone text,
  crisp 1px specular borders, sapphire / vermilion / platinum accents.
- **Light mode — "Archival Paper"**: warm unbleached paper in OKLCH, deep
  charcoal ink, baked static grain, hairline borders.

## Architecture

```txt
                       ┌──────────────────────────────────────────────────┐
                       │                Cloudflare Worker                 │
   origami.paragon.et ──▶  ┌──────────────┐  ┌─────────────────────┐        │
                       │  │ Static Assets │  │ Worker (run-first)  │        │
                       │  │  apps/web/out │  │ /r/pro/*  401 JSON  │── KV ──┼──▶ REGISTRY_KV
                       │  │  not_found:   │  │ /r/theme.json (dyn) │        │   (Pro items,
                       │  │   404-page    │  │ /api/health, webhook│        │    SHA-256 license
                       │  └──────────────┘  └─────────────────────┘        │    cache 600s)
                       └──────────────────────────────────────────────────┘
                                        │
        ┌───────────────────────────────┴───────────────────────────────┐
        │                       Two-registry delivery                   │
        │  Free (public, static)      /r/free/{name}.json               │
        │                             /r/free/radix/{name}.json         │
        │  Pro (KV, Bearer gated)     /r/pro/base|radix|{name}.json     │
        │  Theme (Worker, dynamic)    /r/theme.json?preset&accent&radius│
        └───────────────────────────────────────────────────────────────┘

  Dual WebGL discipline (Spike 2): catalog/gallery pages render static posters;
  live WebGL only mounts inside <ShaderStage> (pool ≤6, IntersectionObserver,
  hard dispose() on exit, FIFO queue, reduced-motion → poster). Chromium caps
  live contexts at 16 — unwrapped N-card galleries silently go black at N>16.
```

## Stack (pinned, verified `pnpm view` 2026-12-30)

| Layer        | Package                                            | Pin                                         |
| ------------ | -------------------------------------------------- | ------------------------------------------- |
| Framework    | next                                               | 16.5.3 (`output: 'export'`)                 |
| Runtime      | react / react-dom                                  | 19.3.1                                      |
| Styling      | tailwindcss                                        | 4.3.5 (CSS-first, `@tailwindcss/turbopack`) |
| Primitives   | @base-ui/react / radix-ui                          | 1.10.0 / 1.10.1                             |
| Motion       | motion (`LazyMotion`)                              | 15.0.3                                      |
| Shaders      | @paper-design/shaders-react                        | 0.0.84                                      |
| Payments     | @polar-sh/sdk (webhooks-only) / @polar-sh/checkout | 1.9.0 / 0.6.2                               |
| Edge         | wrangler / @cloudflare/vitest-plugin               | 4.177.0 / 1.13.2                            |
| Quality      | @biomejs/biome / vitest                            | 2.6.12 / 5.1.2                              |
| Registry CLI | shadcn                                             | 4.24.1                                      |

## Quickstart

```bash
corepack enable && corepack use pnpm@12.31.0   # Node 24 (.nvmrc)
pnpm install
pnpm registry:build          # authoring → apps/web/public/r + dist/r-pro + web manifest
pnpm dev                     # http://localhost:3000
pnpm --filter @origami/worker dev   # http://localhost:8787 (needs apps/web/out)
pnpm build                   # static export → apps/web/out
pnpm lint && pnpm typecheck && pnpm test
```

## Registry usage

```bash
# Free (MIT) — no auth
pnpm dlx shadcn@4.24.1 add @origami/fold-card
pnpm dlx shadcn@4.24.1 add https://origami.paragon.et/r/free/radix/fold-dialog.json

# Pro ($149 lifetime) — Bearer license key from the Polar customer portal
# components.json →
#   "registries": { "@origami-pro": {
#     "url": "https://origami.paragon.et/r/pro/{name}.json",
#     "headers": { "Authorization": "Bearer ORIGAMI-..." } } }
pnpm dlx shadcn@4.24.1 add @origami-pro/refraction-hero

# Theme engine (dynamic registry:theme emitted by the Worker)
pnpm dlx shadcn@4.24.1 add "https://origami.paragon.et/r/theme.json?preset=obsidian&accent=sapphire&radius=0.75"
```

## Branching & commits

- `main` — production. Deploys to Cloudflare via `deploy.yml` **only** after `verify` is green.
- `dev` — integration. `ci.yml` must be **100% green** on `dev` before promotion.
- All work happens on short-lived `feat/*` / `fix/*` branches → **merge into `dev` first**.
- [Conventional Commits](https://www.conventionalcommits.org) enforced by commitlint
  (`feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`, `build`).
- Hooks: `pre-commit` → lint-staged (Biome) + license header check ·
  `commit-msg` → commitlint · `pre-push` → typecheck + unit tests.

## Intern & agent contribution rules

1. Read `AGENTS.md` first — it is binding for humans and AI agents alike.
2. One concern per branch; keep diffs reviewable; never commit generated artifacts.
3. Registry items are authored under `registry/` — never hand-edit
   `apps/web/public/r/**` or `apps/web/src/components/<item>.tsx` (builder-owned).
4. **Zero GSAP / Commons-Clause code inside `registry/free/`** — enforced in CI.
5. Never commit `.dev.vars`, `.env*`, PATs or Polar keys. Ever.

## License breakdown

| Surface                                                                  | License                                                                                                                     |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Platform code (`apps/web`, `worker`, `tools`, CI)                        | MIT — see [LICENSE](LICENSE)                                                                                                |
| Free registry items (`registry/shared`, free primitives, `fold-starter`) | MIT                                                                                                                         |
| Pro registry items                                                       | **Commercial** — delivered privately (never in this public repo)                                                            |
| GSAP blocks                                                              | Pro-only, npm-installed by consumers — Standard No Charge License terms apply to GSAP itself; no GSAP code is vendored here |
