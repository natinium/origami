#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
/**
 * Origami MCP server (stdio, zero-dep JSON-RPC 2.0).
 *
 * Tools:
 *   origami_list_items   — catalog from the generated registry manifest
 *   origami_get_item     — full metadata + install commands + props for one item
 *   origami_search       — fuzzy filter across names/titles/descriptions
 *   origami_theme_url    — build a /r/theme.json install command from options
 *
 * Usage: node tools/origami-mcp/index.mjs   (stdio transport)
 */
import { createInterface } from "node:readline"
import { fileURLToPath } from "node:url"

const HERE = dirname(fileURLToPath(import.meta.url))
const MANIFEST_CANDIDATES = [
	join(HERE, "../../apps/web/src/generated/registry-manifest.json"),
	join(HERE, "../../apps/web/public/llms-full.txt"),
]
const PROPS_CANDIDATES = [join(HERE, "../../apps/web/src/generated/component-props.json")]

function loadJson(paths) {
	for (const p of paths) {
		if (existsSync(p)) return JSON.parse(readFileSync(p, "utf8"))
	}
	return null
}

const manifest = loadJson(MANIFEST_CANDIDATES)
const props = loadJson(PROPS_CANDIDATES) ?? {}
const ITEMS = manifest?.items ?? []
const SITE = "https://origami.paragon.et"

const TOOLS = [
	{
		name: "origami_list_items",
		description: "List every Origami registry item (free MIT + gated pro) with tier and category.",
		inputSchema: {
			type: "object",
			properties: { tier: { type: "string", enum: ["all", "free", "pro"], default: "all" } },
		},
	},
	{
		name: "origami_get_item",
		description: "Full metadata, install command, dependencies, props and AI prompt for one item by slug.",
		inputSchema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] },
	},
	{
		name: "origami_search",
		description: "Search item names, titles and descriptions.",
		inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] },
	},
	{
		name: "origami_theme_url",
		description: "Build the shadcn add command for a live Origami theme (preset/accent/radius).",
		inputSchema: {
			type: "object",
			properties: {
				preset: { type: "string", enum: ["obsidian", "paper", "sapphire", "glacier"] },
				accent: { type: "string", enum: ["sapphire", "vermilion", "platinum"] },
				radius: { type: "number" },
			},
		},
	},
]

function installCommand(item) {
	if (item.tier === "pro") {
		return `npx shadcn@latest add @origami-pro/${item.name}   # requires Authorization: Bearer <ORIGAMI-...> in components.json`
	}
	return `npx shadcn@latest add @origami/${item.name}`
}

function handleTool(name, args) {
	switch (name) {
		case "origami_list_items": {
			const tier = args?.tier ?? "all"
			const rows = ITEMS.filter((i) => tier === "all" || i.tier === tier).map((i) => ({
				slug: i.slug,
				title: i.title,
				tier: i.tier,
				category: i.category,
			}))
			return { content: [{ type: "text", text: JSON.stringify(rows, null, 2) }] }
		}
		case "origami_get_item": {
			const item = ITEMS.find((i) => i.slug === args?.slug)
			if (!item) return { content: [{ type: "text", text: `unknown item: ${args?.slug}` }], isError: true }
			const payload = {
				...item,
				install: installCommand(item),
				docs: `${SITE}/docs/${item.slug}`,
				registryUrl:
					item.tier === "free"
						? `${SITE}/r/free/${item.name}.json (radix: /r/free/radix/${item.name}.json)`
						: `${SITE}/r/pro/${item.name}.json (Bearer gated)`,
				props: props[item.name] ?? [],
			}
			return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] }
		}
		case "origami_search": {
			const q = String(args?.query ?? "").toLowerCase()
			const rows = ITEMS.filter((i) => `${i.name} ${i.title} ${i.description}`.toLowerCase().includes(q)).map((i) => ({
				slug: i.slug,
				title: i.title,
				tier: i.tier,
			}))
			return { content: [{ type: "text", text: JSON.stringify(rows, null, 2) }] }
		}
		case "origami_theme_url": {
			const preset = ["obsidian", "paper", "sapphire", "glacier"].includes(args?.preset) ? args.preset : "obsidian"
			const accent = ["sapphire", "vermilion", "platinum"].includes(args?.accent) ? args.accent : "sapphire"
			const radius = Number.isFinite(args?.radius) ? Math.min(1.25, Math.max(0, args.radius)) : 0.625
			const url = `${SITE}/r/theme.json?preset=${preset}&accent=${accent}&radius=${radius}`
			return { content: [{ type: "text", text: `npx shadcn@latest add "${url}"` }] }
		}
		default:
			return { content: [{ type: "text", text: `unknown tool: ${name}` }], isError: true }
	}
}

const rl = createInterface({ input: process.stdin })
const send = (msg) => process.stdout.write(`${JSON.stringify(msg)}\n`)

rl.on("line", (line) => {
	if (!line.trim()) return
	let msg
	try {
		msg = JSON.parse(line)
	} catch {
		return
	}
	const { id, method, params } = msg
	if (method === "initialize") {
		send({
			jsonrpc: "2.0",
			id,
			result: {
				protocolVersion: "2024-11-05",
				capabilities: { tools: {} },
				serverInfo: { name: "origami-mcp", version: "1.0.0" },
			},
		})
		return
	}
	if (method === "notifications/initialized") return
	if (method === "tools/list") {
		send({ jsonrpc: "2.0", id, result: { tools: TOOLS } })
		return
	}
	if (method === "tools/call") {
		try {
			send({ jsonrpc: "2.0", id, result: handleTool(params?.name, params?.arguments) })
		} catch (err) {
			send({ jsonrpc: "2.0", id, error: { code: -32000, message: String(err) } })
		}
		return
	}
	if (id !== undefined) {
		send({ jsonrpc: "2.0", id, error: { code: -32601, message: `method not found: ${method}` } })
	}
})
