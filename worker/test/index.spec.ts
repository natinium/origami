import { env, SELF } from "cloudflare:test"
import { describe, expect, test } from "vitest"
import { checkLicense, proItemKey, resolveProItem } from "../src/index"
import { PRO_ITEMS_BASE } from "../src/items"

const SECRET = "whsec_b3JnYW1pLXRlc3Qtc2VjcmV0LTMyLWJ5dGVzLXg="

/** Standard Webhooks signature (Spike 4 format): sig = v1,base64(HMAC(secret, id.ts.body)) */
async function sign(
	payload: string,
	secret: string,
	timestamp: number,
	id = "msg_test_1",
): Promise<Record<string, string>> {
	const enc = new TextEncoder()
	const secretBytes = secret.startsWith("whsec_") ? base64Decode(secret.slice(6)) : enc.encode(secret)
	const msg = `${id}.${timestamp}.${payload}`
	const key = await crypto.subtle.importKey("raw", secretBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
	const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg))
	const b64 = btoa(String.fromCharCode(...new Uint8Array(sig)))
	return { "webhook-id": id, "webhook-timestamp": String(timestamp), "webhook-signature": `v1,${b64}` }
}

function base64Decode(s: string): Uint8Array {
	return Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
}

/* cloudflare:test env derives bindings from wrangler.jsonc (no KV in bundle mode);
   the test harness adds REGISTRY_KV via miniflare overrides — cast for typecheck */
const kv = () => (env as unknown as { REGISTRY_KV: KVNamespace }).REGISTRY_KV

async function sha256Hex(input: string): Promise<string> {
	const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input))
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("")
}

describe("worker routing (x-origami-worker proof + static passthrough)", () => {
	test("health returns ok + bundle storage + awaiting polar", async () => {
		const res = await SELF.fetch("http://example.com/api/health")
		expect(res.status).toBe(200)
		const data = (await res.json()) as Record<string, unknown>
		expect(data.ok).toBe(true)
		expect(data.storage).toBe("kv") // KV binding present in tests → auto-detected
		expect(data.polar).toBe("awaiting-founder-keys")
	})

	test("static asset responses carry no worker header (assets serve first)", async () => {
		const res = await SELF.fetch("http://example.com/404.html")
		expect(res.headers.get("x-origami-worker")).toBeNull()
	})

	test("theme.json emits a registry:theme item honoring query params", async () => {
		const res = await SELF.fetch("http://example.com/r/theme.json?preset=sapphire&accent=vermilion&radius=0.5")
		expect(res.status).toBe(200)
		const item = (await res.json()) as { type: string; cssVars: { theme: Record<string, string> } }
		expect(item.type).toBe("registry:theme")
		expect(item.cssVars.theme.radius).toBe("0.5rem")
		expect(item.cssVars.theme["origami-accent"]).toBe("#E84D24")
	})

	test("theme.json defaults are obsidian/sapphire/0.625", async () => {
		const res = await SELF.fetch("http://example.com/r/theme.json")
		const item = (await res.json()) as { cssVars: { theme: Record<string, string> } }
		expect(item.cssVars.theme.radius).toBe("0.625rem")
	})
})

describe("pro registry gate — zero redirects, strict JSON", () => {
	/** public-repo CI builds an EMPTY pro bundle (sources are private); the gate
	 *  must then serve honest 404s — locally (private sources present) it serves 200 */
	const bundleHasItems = Object.keys(PRO_ITEMS_BASE).length > 0

	test("no auth → 401 JSON, no redirect, worker-owned", async () => {
		const res = await SELF.fetch("http://example.com/r/pro/base/refraction-hero.json")
		expect(res.status).toBe(401)
		expect(res.headers.get("x-origami-worker")).toBe("hit")
		expect(res.headers.get("location")).toBeNull()
		const body = (await res.json()) as Record<string, unknown>
		expect(body.error).toBe("unauthorized")
	})

	test("unknown key without polar org → 401 with polar_not_configured detail (never fake-grant)", async () => {
		const res = await SELF.fetch("http://example.com/r/pro/refraction-hero.json", {
			headers: { Authorization: "Bearer ORIGAMI-TEST" },
		})
		// HTTP surface normalizes the internal 503 into 401 — never leaks config state
		expect(res.status).toBe(401)
		expect(res.headers.get("location")).toBeNull()
		const body = (await res.json()) as Record<string, unknown>
		expect(body.detail).toBe("polar_not_configured")
	})

	test("cached license → item served (auth path proven without live Polar)", async () => {
		const hash = await sha256Hex("ORIGAMI-TEST-VALID")
		await kv().put(`lic:${hash}`, "1")
		const res = await SELF.fetch("http://example.com/r/pro/base/refraction-hero.json", {
			headers: { Authorization: "Bearer ORIGAMI-TEST-VALID" },
		})
		if (!bundleHasItems) {
			// public CI: empty pro bundle → authenticated 404, never a leak, never a redirect
			expect(res.status).toBe(404)
			expect(res.headers.get("location")).toBeNull()
			expect(await res.json()).toHaveProperty("error")
			return
		}
		expect(res.status).toBe(200)
		const item = (await res.json()) as { name?: string; files?: unknown[] }
		expect(item.files?.length).toBeGreaterThan(0)
	})

	test("flat URL form serves base style (components.json default)", async () => {
		const hash = await sha256Hex("ORIGAMI-TEST-VALID")
		await kv().put(`lic:${hash}`, "1")
		const res = await SELF.fetch("http://example.com/r/pro/refraction-hero.json", {
			headers: { Authorization: "Bearer ORIGAMI-TEST-VALID" },
		})
		expect(res.status).toBe(bundleHasItems ? 200 : 404)
	})

	test("styles/{style}/ mapping: new-york → radix, origami-base → base", async () => {
		const hash = await sha256Hex("ORIGAMI-TEST-VALID")
		await kv().put(`lic:${hash}`, "1")
		const expected = bundleHasItems ? 200 : 404
		const radix = await SELF.fetch("http://example.com/r/pro/styles/new-york/refraction-hero.json", {
			headers: { Authorization: "Bearer ORIGAMI-TEST-VALID" },
		})
		expect(radix.status).toBe(expected)
		const base = await SELF.fetch("http://example.com/r/pro/styles/origami-base/refraction-hero.json", {
			headers: { Authorization: "Bearer ORIGAMI-TEST-VALID" },
		})
		expect(base.status).toBe(expected)
	})

	test("malformed + trailing-slash /r/pro paths → worker 404 JSON, never assets redirect", async () => {
		for (const path of [
			"/r/pro/base/refraction-hero",
			"/r/pro/base/refraction-hero.json/",
			"/r/pro/styles/weird/name/",
			"/r/pro/",
		]) {
			const res = await SELF.fetch(`http://example.com${path}`)
			expect(res.status).toBe(404)
			expect(res.headers.get("x-origami-worker")).toBe("hit")
			expect(res.headers.get("location")).toBeNull()
			expect(await res.json()).toHaveProperty("error")
		}
	})
})

describe("unit — proItemKey mapping", () => {
	test("maps every canonical form", () => {
		expect(proItemKey("/r/pro/refraction-hero.json")).toEqual({ style: "base", name: "refraction-hero" })
		expect(proItemKey("/r/pro/base/refraction-hero.json")).toEqual({ style: "base", name: "refraction-hero" })
		expect(proItemKey("/r/pro/radix/refraction-hero.json")).toEqual({ style: "radix", name: "refraction-hero" })
		expect(proItemKey("/r/pro/styles/new-york/refraction-hero.json")).toEqual({
			style: "radix",
			name: "refraction-hero",
		})
		expect(proItemKey("/r/pro/styles/origami-base/refraction-hero.json")).toEqual({
			style: "base",
			name: "refraction-hero",
		})
		expect(proItemKey("/r/pro/depth/extra/name.json")).toBeNull()
	})
})

describe("unit — checkLicense", () => {
	const fetchOk = (async () =>
		new Response(JSON.stringify({ status: "granted" }), { status: 200 })) as unknown as typeof fetch
	const fetch404 = (async () => new Response("{}", { status: 404 })) as unknown as typeof fetch

	test("valid polar response → ok and cached (memory)", async () => {
		const envMock = { POLAR_ORG_ID: "org_test" }
		const r1 = await checkLicense("ORIGAMI-GOOD", envMock, fetchOk)
		expect(r1.ok).toBe(true)
		const r2 = await checkLicense("ORIGAMI-GOOD", envMock, (async () => {
			throw new Error("should not be called")
		}) as unknown as typeof fetch)
		expect(r2.ok).toBe(true)
		expect(r2.detail).toBe("memory cache")
	})

	test("404 from polar → 401 invalid", async () => {
		const r = await checkLicense("ORIGAMI-REVOKED", { POLAR_ORG_ID: "org_test" }, fetch404)
		expect(r.ok).toBe(false)
		expect(r.status).toBe(401)
	})

	test("missing POLAR_ORG_ID → 503 polar_not_configured (never fake-grant)", async () => {
		const r = await checkLicense("ORIGAMI-ANY", { POLAR_ORG_ID: undefined }, fetchOk)
		expect(r.ok).toBe(false)
		expect(r.status).toBe(503)
		expect(r.detail).toBe("polar_not_configured")
	})
})

describe("polar webhook — SDK validateEvent inside workerd", () => {
	test("valid signature → 200 received", async () => {
		const payload = JSON.stringify({ type: "order.paid", data: { orderId: "ord_test" } })
		const headers = await sign(payload, SECRET, Math.floor(Date.now() / 1000))
		const res = await SELF.fetch("http://example.com/api/polar/webhook", {
			method: "POST",
			headers: { "content-type": "application/json", ...headers },
			body: payload,
		})
		expect(res.status).toBe(200)
		const data = (await res.json()) as { received: boolean; type: string }
		expect(data.received).toBe(true)
		expect(data.type).toBe("order.paid")
	})

	test("tampered body → 400 invalid_signature", async () => {
		const payload = JSON.stringify({ type: "order.paid", data: { orderId: "ord_test" } })
		const headers = await sign(payload, SECRET, Math.floor(Date.now() / 1000))
		const res = await SELF.fetch("http://example.com/api/polar/webhook", {
			method: "POST",
			headers: { "content-type": "application/json", ...headers },
			body: payload.replace("ord_test", "tampered"),
		})
		expect(res.status).toBe(400)
		expect(((await res.json()) as Record<string, unknown>).error).toBe("invalid_signature")
	})

	test("stale timestamp (>300s) → 400", async () => {
		const payload = JSON.stringify({ type: "order.paid", data: {} })
		const headers = await sign(payload, SECRET, Math.floor(Date.now() / 1000) - 400)
		const res = await SELF.fetch("http://example.com/api/polar/webhook", {
			method: "POST",
			headers: { "content-type": "application/json", ...headers },
			body: payload,
		})
		expect(res.status).toBe(400)
	})
})

describe("phase 3A/3B — 12-item pro catalog + KV-first item resolution", () => {
	/** re-declared here: the original lives inside the routing describe scope */
	const bundleHasItems = Object.keys(PRO_ITEMS_BASE).length > 0
	/** The five Phase 3A landing pages join refraction-hero + kinetic-scroll-story. */
	const PHASE3A_PRO = ["kanso-dev", "lumina-ai", "atelier-studio", "meridian-fintech", "pulse-launch"] as const
	/** The five Phase 3B landing pages complete the 10-page pro catalog. */
	const PHASE3B_PRO = ["sable-commerce", "orbit-changelog", "veritas-trust", "terra-topography", "foundry-cli"] as const
	const ALL_PAGES = [...PHASE3A_PRO, ...PHASE3B_PRO]

	test("all 12 pro names built into the bundle (founder checkout; public CI bundle is empty)", async () => {
		if (!bundleHasItems) return // public-repo CI: metadata-only build, honest skip
		const names = Object.keys(PRO_ITEMS_BASE)
		for (const name of ["refraction-hero", "kinetic-scroll-story", ...ALL_PAGES]) {
			expect(names, `${name} missing from bundle`).toContain(name)
		}
	})

	test("KV-first: KV-seeded item is served before the bundle fallback", async () => {
		const payload = JSON.stringify({ name: "kv-test-item", files: [{ path: "x.tsx", content: "test" }] })
		await kv().put("base/kv-test-item.json", payload)
		const hit = await resolveProItem("base", "kv-test-item", kv())
		expect(hit).toBe(payload)
		await kv().delete("base/kv-test-item.json")
	})

	test("bundle fallback still resolves when KV has no entry", async () => {
		const hit = await resolveProItem("base", "refraction-hero", kv())
		if (!bundleHasItems) {
			expect(hit).toBeNull()
			return
		}
		expect(hit && JSON.parse(hit)).toHaveProperty("files")
	})

	test("gated fetch: kanso-dev base + radix — 401 without key, 200 with cached license", async () => {
		const noKey = await SELF.fetch("http://example.com/r/pro/base/kanso-dev.json")
		expect(noKey.status).toBe(401)
		expect(noKey.headers.get("location")).toBeNull()

		const hash = await sha256Hex("ORIGAMI-TEST-VALID")
		await kv().put(`lic:${hash}`, "1")
		const baseRes = await SELF.fetch("http://example.com/r/pro/base/kanso-dev.json", {
			headers: { Authorization: "Bearer ORIGAMI-TEST-VALID" },
		})
		const radixRes = await SELF.fetch("http://example.com/r/pro/radix/kanso-dev.json", {
			headers: { Authorization: "Bearer ORIGAMI-TEST-VALID" },
		})
		if (!bundleHasItems) {
			expect(baseRes.status).toBe(404)
			expect(radixRes.status).toBe(404)
			return
		}
		expect(baseRes.status).toBe(200)
		expect(radixRes.status).toBe(200)
		const baseItem = (await baseRes.json()) as { name?: string }
		const radixItem = (await radixRes.json()) as { name?: string }
		expect(baseItem.name).toBe("kanso-dev")
		expect(radixItem.name).toBe("kanso-dev")
	})

	test("every phase 3A/3B pro slug passes the gated 200 path (founder checkout)", async () => {
		if (!bundleHasItems) return // public CI: honest skip
		const hash = await sha256Hex("ORIGAMI-TEST-VALID")
		await kv().put(`lic:${hash}`, "1")
		for (const name of ALL_PAGES) {
			const res = await SELF.fetch(`http://example.com/r/pro/base/${name}.json`, {
				headers: { Authorization: "Bearer ORIGAMI-TEST-VALID" },
			})
			expect(res.status, `${name} should serve with a valid license`).toBe(200)
		}
	})
})
