# Origami Launch Playbook (operational)

> The verified Day-1..Day-30 distribution plan. Every artifact referenced here
> is generated locally and committed to this repo — nothing in this document is
> aspirational. Media: `artifacts/launch-clips/` (record-showcase.mts). Mirror:
> `dist/oss-mirror/` (export-oss-mirror.mts). Product: origami.paragon.et.

## Voice rules (all channels)

- Engineer-to-engineer. Show the component, the code, the number. No hype, no
  "revolutionary", no emoji-laden threads.
- Every post links back; the link lives in the REPLY (keeps first-post
  performance clean and lets the demo media breathe).
- One idea per post. A component is a post; a landing page is a thread; a
  technical breakdown is a long-form piece.

---

## 14-Day X Video Queue

| Day | Asset (artifacts/launch-clips/) | Hook (calm, factual)                                                                            | Link target               |
| --- | ------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------- |
| 1   | `ribbed-glass.webm`             | "Ribbed glass in WebGL — 28 flutes, one pooled context, zero Three.js."                         | /docs/ribbed-glass        |
| 2   | `kanso-dev.webm`                | "A developer-docs SaaS page that ships as one shadcn registry item."                            | /preview/kanso-dev        |
| 3   | `bayer-dither.webm`             | "Bayer-dither wave as a hero backdrop — poster-frames under reduced motion."                    | /docs/bayer-dither        |
| 4   | `atelier-studio.webm`           | "Editorial studio site with GSAP baseline reveals — Lenis + GSAP on one ticker."                | /preview/atelier-studio   |
| 5   | `terra-topography.webm`         | "Procedural contour shader in 35 KB of ogl — no Three.js in the bundle."                        | /preview/terra-topography |
| 6   | text post                       | "Why every Origami shader mounts inside a ShaderStage pool (≤5 desktop / ≤3 mobile)."           | /docs/shader-stage        |
| 7   | rest (engage replies only)      | —                                                                                               | —                         |
| 8   | `sable-commerce.webm`           | "Luxury D2C page with a working bag drawer — quantity + subtotal math included."                | /preview/sable-commerce   |
| 9   | `foundry-cli.webm`              | "A stack configurator that writes its own install command — pnpm/npm/bun × 4 runtimes."         | /preview/foundry-cli      |
| 10  | text post                       | "10 studio-grade landing pages ship with the $149 Pro bundle as standalone Next.js templates."  | /docs                     |
| 11  | `orbit-changelog.webm`          | "Changelog page with filterable releases, upvotes and a live diff card."                        | /preview/orbit-changelog  |
| 12  | text post                       | "Dual-variant primitives: identical signatures in @base-ui/react and radix-ui, contract-gated." | /docs/fold-tabs           |
| 13  | `veritas-trust.webm`            | "Compliance matrix with evidence dialogs — procurement-ready without a sales call."             | /preview/veritas-trust    |
| 14  | recap thread                    | "What shipping a 31-item shadcn registry solo actually took."                                   | /docs                     |

Cadence notes: post 09:30–11:00 ET on weekdays; quote-quote your own reply with
the link 4 h later; never post two videos back-to-back without a text post
between them (Days 6/7/10/12 exist for that).

---

## Reddit technical breakdown rules

- **Ratio discipline: 9:1.** Nine genuine technical contributions per
  self-promotional post. Keep a public comment log in this file's git history.
- **Where:** `r/webdev` Showoff Saturday, `r/nextjs` Weekly Showoff, `r/reactjs`
  pure technical drops (math/architecture only — no "check out my library").
- **What a drop looks like:** title states the mechanism ("One WebGL context
  per page: a shader pool for scroll-driven sites"), body = architecture
  explanation + measured numbers + the repo/link in a clearly-labeled final
  paragraph. No marketing voice, no pricing in the post body.
- **Never:** cross-post the same asset to two subs the same week; reply to
  criticism with anything but specifics; mention the $149 tier in r/reactjs.
- **Asset rules:** use `.webm` for clips; Reddit loops short clips — 8–12 s
  with the subject visible in the first second performs best.

---

## Two-stage Product Hunt launch checklist

### Launch #1 — Free MIT library

1. Mirror the public repo: `node tools/scripts/export-oss-mirror.mts` → push
   `dist/oss-mirror/` as the public `paragon/origami-ui` repository.
2. Submit the directory listings first (below) so the PH gallery has links.
3. Asset kit: 1 gallery image per flagship component (posters from
   `record-showcase.mts`), tagline ≤ 60 chars ("Studio-grade motion components
   native to shadcn/ui"), first comment = architecture summary + install one-
   liner.
4. Day-of: reply to every question with code, not thanks. Ship a visible fix
   within 24 h of the top bug report and update the first comment changelog.

### Launch #2 — Pro $149 lifetime + 10 landing pages

1. Only after #1 has ≥ 500 signups and the KV/Polar flow has been exercised
   end-to-end (test license key → gated `/r/pro` fetch → template ZIP download).
2. Asset kit: per-page preview loops (clips), the 11-template ZIP inventory in
   the gallery, live `/preview/<slug>` links in the first comment.
3. Pricing copy pinned: "$149 once — 10 landing pages + every future Pro item,
   no subscription." Ethiopian payout already validated via the Polar test.

---

## Directory submission checklist

- [ ] `ui.shadcn.com/docs/directory` — submit the FREE registry URL
      (`https://origami.paragon.et/r/free/registry.json`) + docs homepage.
- [ ] `21st.dev` — publish 3 flagship items (ribbed-glass, fold-tabs,
      spotlight-card) from `dist/oss-mirror/registry/`.
- [ ] `Shoogle` — submit with the same mirror; category: motion/shaders.
- [ ] Verify every listing resolves the install command end-to-end:
      `pnpm dlx shadcn@latest add @origami/<name>` on a clean Next.js app.
- [ ] Re-submit on version bumps that add items (keep a log here).

## Artifact freshness

Regenerate before every public push:

```bash
pnpm registry:build && pnpm templates:build
node tools/scripts/export-oss-mirror.mts
pnpm serve &           # then, in another shell:
node tools/scripts/record-showcase.mts
```
