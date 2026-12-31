# AGENTS.md — binding rules for AI agents and humans working on Origami

Scope: every path in this repository. These rules are enforced by CI, not by goodwill.

## 0. Identity

- Product: **Origami** (`origami.paragon.et`, Paragon Ethiopia). Namespaces `@origami` (free) / `@origami-pro` (paid).
- Stack is **locked** (see README table). Do not introduce new runtime deps without an evidence note in the PR body.

## 1. Tooling

- **pnpm only.** Never `npm install` / `npm run` / `yarn`. Pin versions exactly (no `^` ranges in workspace manifests).
- Node 24 (`.nvmrc`). Wrangler 4.177.x. shadcn CLI via `pnpm dlx shadcn@4.24.1`.

## 2. Truth & evidence

- Never guess package names, APIs or versions: verify with `pnpm view`, `--help`, or a spike; cite the command in the PR.
- Mark anything not yet verifiable as `[UNVERIFIED]` in notes, never in shipped code/docs.

## 3. Secret hygiene (zero leaks)

- Secrets (`GITHUB_TOKEN`, `CLOUDFLARE_API_TOKEN`, `POLAR_*`, `.dev.vars`) come from the environment only.
- `.env*`, `.dev.vars`, `dist/`, `out/` are gitignored. Never paste tokens into issues, logs or READMEs.

## 4. Registry authoring (verified contracts — Spike 1/5)

- Authoring lives in `registry/` only. Builder output is never hand-edited.
- `cssVars.theme` keys are **dashless** (`"fold-surface"`, never `"--fold-surface"`).
- `css` is a **record** (selector → declarations). `@keyframes` go top-level in `css`.
  **Never** nest `@theme` inside `css` (shadcn@4.24.1 crashes — magicui#959).
- Guarantee a reference to every keyframe name (utility class or `animation:` shorthand) or Tailwind drops it.
- `files[].target` must be explicit (`""` for default components/<name>.tsx placement).
- `registryDependencies` are always **namespaced** (`@origami/…`, `@origami-pro/…`) — bare names silently resolve to ui.shadcn.com.
- Cross-item imports use final install paths (`@/components/<item>`); the repo tsconfig excludes `registry/pages` (they only typecheck in consumers).

## 5. License & leak gates (CI-enforced)

- Free items: MIT only. **Zero GSAP imports, zero Commons-Clause-derived code** (`React Bits`, `Animate UI`, `Aceternity`) anywhere in `registry/free/`.
- Pro sources live in `registry/pro/` — **gitignored**. If a Pro name appears under `apps/web/public/` or `out/`, CI fails (`pnpm leak:check`).
- Every registry source file starts with the license header (`Origami Free — MIT` / `Origami Pro — Commercial`).

## 6. WebGL discipline (Spike 2, production pattern)

- Chromium caps live WebGL contexts at **16**; eviction is silent and permanent (black canvas).
- Live shaders mount **only** inside `<ShaderStage>`: pool ≤6, IntersectionObserver `rootMargin 250px`, hard unmount (`dispose()`) on exit, FIFO queue, `prefers-reduced-motion` → static poster, unexpected `webglcontextlost` → poster + one-shot remount.
- Catalog/gallery/bento surfaces render static posters, never live contexts.

## 7. Static export constraints

- `next.config.ts` must keep `output: "export"`, `images.unoptimized`, the `turbopack.rules` CSS block — and must NOT contain `cacheComponents`/`partialPrefetching`.
- Dynamic routes: `generateStaticParams` + `export const dynamicParams = false`.
- Every new route must produce a static `.html` under `out/` (checked by CI).

## 8. Worker invariants (Spike 3/4)

- `/r/pro/*` is 100% Worker-owned: strict JSON 401/404, **never** fall through to `ASSETS`, **never** redirect (shadcn#11071).
- Polar webhook verification uses `webhooks.validateEvent` from `@polar-sh/sdk/2026-10` inside try/catch (it **throws**). No `nodejs_compat`.
- License checks are SHA-256 hashed before touching KV (TTL 600s). Access is granted **only** via webhook → license key; never from the checkout `success` event.
