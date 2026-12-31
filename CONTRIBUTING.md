# Contributing to Origami

Thanks for helping build Origami. This repo follows a strict but simple workflow.

## Setup

```bash
corepack enable && corepack use pnpm@12.31.0   # Node 24 via .nvmrc
pnpm install
pnpm registry:build && pnpm dev
```

## Workflow

1. Branch from the **latest `dev`** — never from `main`:

   ```bash
   git checkout dev && git pull
   git checkout -b feat/your-feature
   ```
2. Conventional Commits only (`feat: …`, `fix(docs): …`, `chore(ci): …`).
   commitlint runs on every commit message; lint-staged runs Biome on staged files.
3. Before pushing, make sure local gates pass:

   ```bash
   pnpm lint && pnpm typecheck && pnpm test
   pnpm registry:build && pnpm registry:validate && pnpm license:check && pnpm leak:check
   ```
4. Push your branch and open a PR **into `dev`**. CI must be green before review.
5. Promotion `dev → main` happens only when `dev` CI is fully green; `main`
   deploys to production Cloudflare automatically.

## What reviewers look for

- **Evidence**: any new dependency/API claim links a `pnpm view`/`--help` output or spike report.
- **Registry hygiene**: dashless `cssVars.theme` keys, top-level `@keyframes`, namespaced `registryDependencies`, explicit `files[].target` (see `AGENTS.md` §4).
- **License hygiene**: no GSAP/Commons-Clause code in free items; license headers on every registry source.
- **Static-export safety**: no server-only APIs; dynamic routes static-params only.

## Registry item checklist

- [ ] `registry/manifests/<name>.json` (tier, class, variant, category, description, deps)
- [ ] Source in `registry/shared/` (Class 1) or `registry/primitives/{base,radix}/` (Class 2) or `registry/pages/` (Class 3)
- [ ] Demo in `registry/demos/<name>.demo.tsx`
- [ ] License header on every file
- [ ] `pnpm registry:build` → `pnpm registry:validate` clean, item visible in `/docs`
