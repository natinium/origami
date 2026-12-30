#!/usr/bin/env node
import { readFileSync, statSync } from "node:fs"
/**
 * Static server with Next-export resolution parity (zero deps).
 * Mirrors Cloudflare Workers Static Assets (html_handling: auto-trailing-slash):
 *   1. exact file → serve        2. path+".html" → serve (200, no redirect)
 *   3. path+"/index.html"        4. 404.html with a 404 status
 * Lives inside apps/web so no parent-directory traversal is needed.
 */
import { createServer } from "node:http"
import { join, normalize, resolve } from "node:path"

const ROOT = resolve(process.argv[2] ?? "out")
const PORT = Number(process.argv[3] ?? 4173)

function isFile(p) {
	try {
		return statSync(p).isFile()
	} catch {
		return false
	}
}

function resolvePath(path) {
	const clean = path.split("?")[0].split("#")[0].replace(/^\/+/, "")
	const fs = normalize(join(ROOT, clean))
	if (!fs.startsWith(ROOT)) return null
	if (isFile(fs)) return { file: fs, status: 200 }
	if (isFile(`${fs}.html`)) return { file: `${fs}.html`, status: 200 }
	if (isFile(join(fs, "index.html"))) return { file: join(fs, "index.html"), status: 200 }
	const fallback = join(ROOT, "404.html")
	if (isFile(fallback)) return { file: fallback, status: 404 }
	return null
}

const types = {
	html: "text/html; charset=utf-8",
	json: "application/json; charset=utf-8",
	js: "text/javascript",
	css: "text/css",
	svg: "image/svg+xml",
	woff2: "font/woff2",
	txt: "text/plain; charset=utf-8",
	ico: "image/x-icon",
}

createServer((req, res) => {
	const hit = resolvePath(req.url ?? "/")
	if (!hit) {
		res.writeHead(404)
		res.end("not found")
		return
	}
	try {
		const body = readFileSync(hit.file)
		const ext = hit.file.split(".").pop() ?? ""
		res.writeHead(hit.status, {
			"content-type": types[ext] ?? "application/octet-stream",
			"content-length": body.length,
		})
		res.end(body)
	} catch {
		res.writeHead(404)
		res.end("not found")
	}
}).listen(PORT, "127.0.0.1", () => {
	console.log(`static server on http://127.0.0.1:${PORT} root=${ROOT}`)
})
