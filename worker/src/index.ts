/// <reference types="@cloudflare/workers-types" />

/**
 * Origami Worker — production registry gate (Spike 3 + Spike 4 contracts).
 *
 * Routing (run_worker_first: /api/*, /r/pro/*, /r/theme.json):
 *   - static assets NEVER invoke the worker (proven by x-origami-worker absence)
 *   - /r/pro/* is 100% worker-owned: strict JSON 401/404, ZERO redirects,
 *     never falls through to ASSETS (shadcn #11071 header-loss + redirect traps)
 *   - license validation: Polar customer-portal validate (no auth endpoint,
 *     body {key, organization_id}; 200=granted, 404=invalid) with a
 *     SHA-256-hashed 600s cache (KV when the binding exists, isolate memory
 *     otherwise — bundle mode)
 *   - /r/theme.json emits a live registry:theme item (theme engine in
 *     tools/registry-tools, single source with the web customizer)
 *   - /api/polar/webhook verifies via @polar-sh/sdk/2026-10 webhooks.validateEvent
 *     (throws — always wrapped; no nodejs_compat needed, verified Spike 4)
 */
import { webhooks as polarWebhooks } from "@polar-sh/sdk/2026-10"
import { resolveStyle } from "../../tools/registry-tools/src/styles.ts"
import { buildThemeItem, parseThemeQuery } from "../../tools/registry-tools/src/theme.ts"
import { PRO_ITEMS_BASE, PRO_ITEMS_RADIX } from "./items.ts"

export interface Env {
	/** Optional — KV mode activates automatically when the binding exists. */
	REGISTRY_KV?: KVNamespace
	ASSETS: Fetcher
	/** Non-secret Polar org id — [AWAITING FOUNDER POLAR KEYS] */
	POLAR_ORG_ID?: string
	/** Webhook signing secret (whsec_…) — set via .dev.vars / wrangler secret */
	POLAR_WEBHOOK_SECRET?: string
	ORIGAMI_FREE_BASE_URL?: string
}

const WORKER_HEADER = "x-origami-worker"
const LICENSE_TTL_SECONDS = 600

let workerHits = 0
/** isolate-level license cache (bundle mode) — key: sha256(key) → expiry ms */
const licenseCache = new Map<string, number>()

function json(body: unknown, status: number): Response {
	const headers = new Headers({ "content-type": "application/json; charset=utf-8" })
	headers.set(WORKER_HEADER, "hit")
	headers.set("cache-control", "no-store")
	return new Response(JSON.stringify(body), { status, headers })
}

function unauthorized(detail: string): Response {
	return json({ error: "unauthorized", detail }, 401)
}

async function sha256Hex(input: string): Promise<string> {
	const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input))
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("")
}

export interface LicenseCheckResult {
	ok: boolean
	status: number
	detail: string
}

export async function checkLicense(
	licenseKey: string,
	env: Pick<Env, "REGISTRY_KV" | "POLAR_ORG_ID">,
	fetchImpl: typeof fetch = fetch,
): Promise<LicenseCheckResult> {
	if (!licenseKey.trim()) return { ok: false, status: 401, detail: "missing license key" }
	const hash = await sha256Hex(licenseKey)

	// 1. cache (KV first, isolate memory fallback)
	if (env.REGISTRY_KV) {
		const hit = await env.REGISTRY_KV.get(`lic:${hash}`)
		if (hit === "1") return { ok: true, status: 200, detail: "kv cache" }
	} else {
		const expiry = licenseCache.get(hash)
		if (expiry !== undefined && expiry > Date.now()) return { ok: true, status: 200, detail: "memory cache" }
		if (expiry !== undefined) licenseCache.delete(hash)
	}

	// 2. live validation against Polar (customer-portal endpoint — no auth)
	if (!env.POLAR_ORG_ID) {
		// [AWAITING FOUNDER POLAR KEYS] — honest failure, never a fake grant
		return { ok: false, status: 503, detail: "polar_not_configured" }
	}
	let res: Response
	try {
		res = await fetchImpl("https://api.polar.sh/v1/customer-portal/license-keys/validate", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ key: licenseKey, organization_id: env.POLAR_ORG_ID }),
		})
	} catch {
		return { ok: false, status: 502, detail: "license_validation_unreachable" }
	}
	if (res.status === 200) {
		const data = (await res.json().catch(() => ({}))) as { status?: string }
		if (data.status === "granted" || data.status === "active") {
			if (env.REGISTRY_KV) {
				await env.REGISTRY_KV.put(`lic:${hash}`, "1", { expirationTtl: LICENSE_TTL_SECONDS })
			} else {
				licenseCache.set(hash, Date.now() + LICENSE_TTL_SECONDS * 1000)
			}
			return { ok: true, status: 200, detail: "polar validated" }
		}
		return { ok: false, status: 401, detail: `license status ${data.status ?? "unknown"}` }
	}
	if (res.status === 404) return { ok: false, status: 401, detail: "unknown or revoked license key" }
	return { ok: false, status: 502, detail: "license_validation_failed" }
}

/** URL → KV/bundle key mapping (PRD §4.2.4 + Spike 3 gotcha 4: flat = base). */
export function proItemKey(pathname: string): { style: "base" | "radix"; name: string } | null {
	const nested = pathname.match(/^\/r\/pro\/styles\/([a-z0-9-]+)\/([a-z0-9-]+)\.json$/)
	const twoSeg = pathname.match(/^\/r\/pro\/(base|radix)\/([a-z0-9-]+)\.json$/)
	const flat = pathname.match(/^\/r\/pro\/([a-z0-9-]+)\.json$/)
	if (nested) return { style: resolveStyle(nested[1]), name: nested[2] }
	if (twoSeg) return { style: twoSeg[1] as "base" | "radix", name: twoSeg[2] }
	if (flat) return { style: "base", name: flat[1] }
	return null
}

/**
 * KV-first pro item resolution (Phase 3A).
 *
 * When the REGISTRY_KV binding exists (local wrangler.dev.jsonc, or prod once
 * the founder provisions a KV-scoped token), items are served straight from
 * KV keys `{style}/{name}.json` — seeded by tools/scripts/seed-local-kv.mts /
 * kv-push-pro.sh. The bundle (dist/r-pro/pro-only imports) stays the fallback
 * so a KV outage can never take the registry down, and CI bundle-mode keeps
 * working with zero KV. Exported for the workerd test suite.
 */
export async function resolveProItem(style: "base" | "radix", name: string, kv?: KVNamespace): Promise<string | null> {
	if (kv) {
		const hit = await kv.get(`${style}/${name}.json`)
		if (hit) return hit
	}
	const items = style === "radix" ? PRO_ITEMS_RADIX : PRO_ITEMS_BASE
	const item = items[name]
	return item ? JSON.stringify(item) : null
}

export default {
	async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
		++workerHits
		console.count("worker-hit")
		console.log("worker-hit", workerHits)
		const url = new URL(request.url)
		const path = url.pathname

		// --- health ---
		if (path === "/api/health") {
			return json(
				{
					ok: true,
					service: "origami",
					version: 1,
					storage: env.REGISTRY_KV ? "kv" : "bundle",
					polar: env.POLAR_ORG_ID ? "configured" : "awaiting-founder-keys",
				},
				200,
			)
		}

		// --- polar webhook (signature-verified via SDK; throws on any failure) ---
		if (path === "/api/polar/webhook" && request.method === "POST") {
			if (!env.POLAR_WEBHOOK_SECRET) {
				return json({ error: "webhook_not_configured" }, 503)
			}
			const headers: Record<string, string> = {}
			request.headers.forEach((v, k) => {
				headers[k] = v
			})
			const body = await request.text()
			try {
				const event = await polarWebhooks.validateEvent(body, headers, env.POLAR_WEBHOOK_SECRET)
				console.log("polar-webhook", event.type)
				return json({ received: true, type: event.type }, 200)
			} catch (err) {
				console.log("polar-webhook-rejected", err instanceof Error ? err.message : "unknown")
				return json({ error: "invalid_signature" }, 400)
			}
		}

		// --- dynamic theme registry (registry:theme from the shared engine) ---
		if (path === "/r/theme.json") {
			const query = parseThemeQuery({
				preset: url.searchParams.get("preset") ?? undefined,
				accent: url.searchParams.get("accent") ?? undefined,
				radius: url.searchParams.get("radius") ?? undefined,
			})
			return json(buildThemeItem(query), 200)
		}

		// --- pro registry gate ---
		if (path.startsWith("/r/pro/")) {
			const key = proItemKey(path)
			if (!key) {
				// every malformed /r/pro/* path is worker-owned JSON — never assets
				return json({ error: "not_found" }, 404)
			}
			const auth = request.headers.get("Authorization") ?? ""
			const licenseKey = auth.startsWith("Bearer ") ? auth.slice(7).trim() : ""
			const check = await checkLicense(licenseKey, env)
			if (!check.ok) return unauthorized(check.detail)

			const item = await resolveProItem(key.style, key.name, env.REGISTRY_KV)
			if (item === null) return json({ error: "not_found" }, 404)
			return new Response(item, {
				status: 200,
				headers: {
					"content-type": "application/json; charset=utf-8",
					"cache-control": "no-store",
					[WORKER_HEADER]: "hit",
				} as HeadersInit,
			})
		}

		// --- everything else: static assets ---
		return env.ASSETS.fetch(request)
	},
} satisfies ExportedHandler<Env>
