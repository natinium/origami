/// <reference types="@cloudflare/workers-types" />

/**
 * Orgami Worker — skeleton (full registry gate ships on feat/vertical-slice).
 * Worker-owned responses carry `x-orgami-worker: hit` (Spike 3 invocation proof).
 * Static asset responses must NEVER have this header.
 */
interface Env {
	REGISTRY_KV: KVNamespace
	ASSETS: Fetcher
}

let workerHits = 0

function json(body: unknown, status: number): Response {
	const headers = new Headers({ "content-type": "application/json; charset=utf-8" })
	headers.set("x-orgami-worker", "hit")
	return new Response(JSON.stringify(body), { status, headers })
}

export default {
	async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
		++workerHits
		console.count("worker-hit")
		console.log("worker-hit", workerHits)
		const url = new URL(request.url)

		if (url.pathname === "/api/health") {
			return json({ ok: true, service: "orgami", version: 1 }, 200)
		}

		return env.ASSETS.fetch(request)
	},
} satisfies ExportedHandler<Env>
