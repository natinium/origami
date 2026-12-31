# Founder checklist — bring the live site up + connect Polar

Everything in the repo is green (CI 5/5 on `dev`, promotion merged, all local
gates). The **only** thing standing between this repo and a live
`origami.paragon.et` is one Cloudflare token permission toggle and (later) the
Polar org. Exact steps:

## 1. Cloudflare token — one toggle (blocked the launch deploy)

The token used for this launch (`cfat_…80626`) can read zones and scripts but
**cannot deploy**. Verified against the API:

| Attempt               | Endpoint                                  | Result                                    |
| --------------------- | ----------------------------------------- | ----------------------------------------- |
| Deploy worker         | `PUT /accounts/…/workers/scripts/origami` | `403 No access to the specified resource` |
| workers.dev subdomain | `GET /accounts/…/workers/subdomain`       | `403`                                     |
| KV namespaces         | `POST /accounts/…/storage/kv/namespaces`  | `403 Authentication error`                |
| Custom domains        | `GET /accounts/…/workers/domains`         | `403`                                     |

Fix (dashboard → My Profile → API Tokens → edit the token → add permissions):

- **Account → Workers Scripts → Edit** (deploys the Worker)
- **Account → Workers Assets → Edit** (uploads `apps/web/out` static assets)
- **Account → Workers KV Storage → Edit** (optional KV mode for the Pro registry)
- **Account → Workers Domains → Edit** + **Zone → Workers Routes → Edit** (custom domain `origami.paragon.et`)
- User → Memberships → Read (optional, silences a wrangler warning)

Then deploy from a machine with the private `registry/pro/` sources:

```bash
export CLOUDFLARE_API_TOKEN=cfat_…      # the upgraded token
export CLOUDFLARE_ACCOUNT_ID=77f53c347cf00ced45697bcaf310633c
bash tools/scripts/deploy-production.sh
```

This builds everything, runs every gate, deploys the Worker (static assets +
bundle-mode Pro registry) and smoke-tests 7 live paths.

## 2. GitHub Actions deploy (optional CI path)

- Settings → Secrets and variables → Actions → New repository secret:
  - `CLOUDFLARE_API_TOKEN`
  - `CLOUDFLARE_ACCOUNT_ID`
  - `CF_KV_NAMESPACE_ID` (only if you created a KV namespace)
- Actions tab → **Deploy** → Run workflow (it auto-runs on every push to `main`).
- Note: CI deploys an **empty Pro bundle** (Pro sources are private by design).
  Run `deploy-production.sh` locally after CI deploys to ship the real Pro items,
  or wire the private sources into CI via a deploy key later.

## 3. Branch protection (UI toggles — PAT lacks repo-admin)

- Settings → Branches → Add rule → `dev`: require the 5 CI checks
  (`Lint + Typecheck + Unit`, `Registry build + validate + license/leak gates`,
  `Static export build`, `Worker tests (workerd)`, `Playwright + axe`).
- Same for `main` if you want a second human gate.

## 4. Custom domain `origami.paragon.et`

The zone `paragon.et` (Cloudflare zone `842b02c6ba82114bcee13d24e37857b6`) is in
this account and reachable. After upgrading the token either:

```bash
curl -X PUT "https://api.cloudflare.com/client/v4/accounts/77f53c347cf00ced45697bcaf310633c/workers/domains" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/json" \
  -d '{"zone_id":"842b02c6ba82114bcee13d24e37857b6","hostname":"origami.paragon.et","service":"origami","environment":"production"}'
```

or add it in the dashboard: Workers & Pages → origami → Settings → Domains & Routes.

## 5. Polar org (when ready) — `[AWAITING FOUNDER POLAR KEYS]`

1. Create the Polar org + product: **Origami Pro — $149 lifetime**.
2. Dashboard → checkout settings → set the success redirect to `https://origami.paragon.et/docs?checkout=success`.
3. Copy the **Client Subscription/Checkout URL** into:
   - `apps/web/.env.local` → `NEXT_PUBLIC_POLAR_CHECKOUT_URL=…` (rebuild the site),
   - GitHub Actions secret `NEXT_PUBLIC_POLAR_CHECKOUT_URL` if deploying from CI.
4. Webhooks → add endpoint `https://<your-worker>/api/polar/webhook` (the Worker
   verifies signatures via `webhooks.validateEvent`), then
   `wrangler secret put POLAR_WEBHOOK_SECRET` with the `whsec_…` value.
5. Copy the **Organization ID** → `wrangler vars put POLAR_ORG_ID` (Worker var,
   non-secret) — this enables live license validation at `/r/pro/*`.
6. Domain verification: add the `_polar-challenge` TXT record on `paragon.et` if
   Polar requests it for the checkout embed host.
7. Buy a test license → verify the full loop:
   `/docs/refraction-hero` → Unlock modal → paste `ORIGAMI-…` key → source tabs
   unlock → `shadcn add @origami-pro/refraction-hero` works from a consumer.

## 6. GitHub PAT (housekeeping)

The launch PAT was shared in chat — rotate it after this launch
(Settings → Developer settings → Fine-grained tokens). The repo needs no
secrets beyond the Cloudflare ones above.
