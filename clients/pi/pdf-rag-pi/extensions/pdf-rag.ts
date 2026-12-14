/** pi 原生适配:与 MCP 共用 REST v2 的有界 JSON 协议。 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

const BASE = (process.env.PDF_RAG_URL ?? "http://127.0.0.1:8100").replace(/\/+$/, "");
const TIMEOUT_MS = Number(process.env.PDF_RAG_TIMEOUT_MS ?? 30000);

function url(path: string, params: Record<string, unknown>, prefix = "/api/v2") {
	const qs = new URLSearchParams();
	for (const [key, value] of Object.entries(params)) {
		if (Array.isArray(value)) {
			if (key === "files" && value.length === 0) qs.set(key, "");
			for (const item of value) qs.append(key, String(item));
		} else if (value !== undefined && value !== null && value !== "") {
			qs.set(key, String(value));
		}
	}
	return `${BASE}${prefix}${path.startsWith("/") ? "" : "/"}${path}${qs.size ? `?${qs}` : ""}`;
}

async function request(path: string, params: Record<string, unknown>, prefix = "/api/v2") {
	const response = await fetch(url(path, params, prefix), { signal: AbortSignal.timeout(TIMEOUT_MS) });
	if (!response.ok) {
		const body = await response.text();
		const hint = response.status === 409 && /"code"\s*:\s*"SOURCE_CHANGED"/.test(body)
			? " 原件已变更，请重索引后重新检索，不要混引不同版本。" : "";
		throw new Error(`PDF-RAG HTTP ${response.status}: ${body.slice(0, 1000)}${hint}`);
	}
	return response;
}

const query = Type.String({ minLength: 1, maxLength: 200 });
const providerLimit = Type.Optional(Type.Integer({ minimum: 1, maximum: 30 }));
const file = Type.String({ description: "库内相对路径,来自搜索/文件列表" });
const files = Type.Optional(Type.Array(Type.String(), {
	maxItems: 50, description: "精确文件路径集合;省略不限,空数组表示零命中",
}));
const modes = [Type.Literal("fts"), Type.Literal("mixed"), Type.Literal("vector")];
const structured = Type.Optional(Type.Boolean({ default: false, description: "启用无模型的实验性实体扩展" }));
const expected_md5 = Type.Optional(Type.String({
	pattern: "^[0-9a-fA-F]{32}$",
	description: "取同一文件的 snippet_ref.index_md5 或 grep 命中页的 index_md5 校验原件;409 SOURCE_CHANGED 时请重索引,不可混引",
}));
const cursor = Type.Optional(Type.String({ description: "上一批的next_cursor;保持其余筛选条件不变" }));
const max_chars = Type.Optional(Type.Integer({ minimum: 256, maximum: 12000, description: "整次文本预算,默认8000" }));
const category = Type.Optional(Type.String({ description: "类别,先用list_categories读取" }));

export default function pdfRagExtension(pi: ExtensionAPI) {
	function register(name: string, label: string, description: string, path: string,
		parameters: ReturnType<typeof Type.Object>) {
		pi.registerTool({
			name: `pdf_rag_${name}`, label, description, parameters,
			annotations: { readOnlyHint: true },
			promptSnippet: description,
			promptGuidelines: [
					"返回 schema_version=2 的 JSON。truncated=true 表示内容不完整;只有返回非空 next_cursor 才用 cursor 续读。search 的 continuation.type=refine_query 表示应缩小范围重查。",
					"snippet 仅供定位,先核对型号、条件和原文;检查 warnings/degraded,重排分不是答案正确率。",
					"核对原件时将 snippet_ref.index_md5 或 grep 页的 index_md5 传入 expected_md5;409 SOURCE_CHANGED 时请重索引,不能混引。",
				"检索的是手册语料,不是工作区文件;status不主动探测上游。",
			],
			async execute(_id, params) {
				const response = await request(path, params);
				const data = await response.json();
				return { content: [{ type: "text", text: JSON.stringify(data) }], details: data };
			},
		});
	}

	function registerProvider(name: string, label: string, description: string, path: string,
		parameters: ReturnType<typeof Type.Object>) {
		pi.registerTool({
			name: `pdf_rag_${name}`, label, description, parameters,
			annotations: { readOnlyHint: true }, promptSnippet: description,
			async execute(_id, params) {
				const values = params as Record<string, unknown>;
				const route = path.replace(/\{(provider|product_id)\}/g, (_match, key: string) =>
					encodeURIComponent(String(values[key] ?? "")));
				const query = { ...values };
				delete query.provider;
				delete query.product_id;
				const response = await request(route, query, "/api");
				const data = await response.json();
				return { content: [{ type: "text", text: JSON.stringify(data) }], details: data };
			},
		});
	}

	register("search", "手册检索", "检索参数/规格,默认混合召回与重排;返回候选页和片段,注意降级提示。", "search", Type.Object({
		query, category,
		top_k: Type.Optional(Type.Integer({ minimum: 1, maximum: 20 })),
		file: Type.Optional(Type.String({ description: "文件路径字面子串" })), files,
		max_per_doc: Type.Optional(Type.Integer({ minimum: 0, maximum: 20 })),
		mode: Type.Optional(Type.Union(modes, { default: "mixed" })),
		rerank: Type.Optional(Type.Boolean({ default: true })), structured,
		detail: Type.Optional(Type.Union([Type.Literal("standard"), Type.Literal("compact"), Type.Literal("debug")], { default: "standard" })),
	}));
	register("find_evidence", "手册证据", "按问题和可选型号、文件范围查证据，默认全文检索(fts)，不重排。MANUAL_AMBIGUOUS 时核对 manuals，再用 files 指定一份手册，不跨版本混用条件。", "evidence", Type.Object({
		query, model_no: Type.Optional(Type.String()), category, files,
		top_k: Type.Optional(Type.Integer({ minimum: 1, maximum: 5 })),
		include_context: Type.Optional(Type.Boolean({ description: "回读命中页及相邻页，可能触发 OCR。source_verified 仅指版本和页号；看 snippet_match 判断片段是否对齐。" })),
		mode: Type.Optional(Type.Union(modes, { default: "fts" })),
		rerank: Type.Optional(Type.Boolean({ default: false })), structured,
	}));
	register("resolve_part", "元器件识别", "按型号或商品编号查候选；省略 provider 只查本地，明确指定 lcsc 才在线查询。exact 不表示手册唯一，另看 manual_resolution，不要默认选第一份。", "resolve-part", Type.Object({
		query, provider: Type.Optional(Type.String()), limit: providerLimit,
	}));

	registerProvider("list_providers", "元器件数据源", "列出数据源、启用状态和能力,不探测上游。", "/providers", Type.Object({}));
	registerProvider("provider_search", "元器件搜索", "按需查询已启用数据源并返回全部候选。", "/providers/{provider}/search", Type.Object({
		provider: Type.String(), query, limit: providerLimit,
	}));
	registerProvider("provider_part", "元器件详情", "读取一个明确商品编号的参数、库存和阶梯价。", "/providers/{provider}/products/{product_id}", Type.Object({
		provider: Type.String(), product_id: Type.String(),
	}));
	registerProvider("provider_documents", "元器件手册", "列出商品附件与已绑定本地手册,不自动下载。", "/providers/{provider}/products/{product_id}/documents", Type.Object({
		provider: Type.String(), product_id: Type.String(),
		local_only: Type.Optional(Type.Boolean({ description: "仅查明确商品编号的本地绑定,不请求上游附件" })),
	}));

	register("grep", "手册精确查找", "按正则、字面或符号查找,不调用模型;每页聚合contexts,计数是索引文本口径。", "grep", Type.Object({
		pattern: Type.String({ minLength: 1, maxLength: 300 }), category,
		file: Type.Optional(Type.String()), files, cursor,
		max_hits: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
		context: Type.Optional(Type.Integer({ minimum: 0, maximum: 500 })),
		match_mode: Type.Optional(Type.Union([Type.Literal("regex"), Type.Literal("literal"), Type.Literal("symbol")], {
			default: "regex", description: "regex 正则;literal 精确字面;symbol 字面匹配且下划线与空白等价",
		})),
		flex_separator: Type.Optional(Type.Boolean({ description: "regex 模式下是否将下划线和空白视为等价,默认开启" })),
	}));
	register("read_page", "手册读页", "读PDF物理页或Markdown一级标题伪页;低文本页可能调用OCR。", "page", Type.Object({
		file, page: Type.Integer({ minimum: 1 }), max_chars, cursor, expected_md5,
	}));
	register("read_pages", "手册多页", "一次读最多50页,pages如62-65;max_chars为整次预算。", "pages", Type.Object({
		file, pages: Type.String(), max_chars, cursor, expected_md5,
	}));
	register("read_section", "手册章节", "使用目录section_id读取章节,重复标题由标识区分。", "section", Type.Object({
		file, section_id: Type.String(), max_chars, cursor, expected_md5,
	}));
	register("get_outline", "手册目录", "分页取目录和section_id,默认前两级;PDF无书签时不猜章节。", "outline", Type.Object({
		file, cursor,
		max_level: Type.Optional(Type.Integer({ minimum: 1, maximum: 6 })),
		limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
	}));
	register("list_categories", "手册分类", "列出索引类别,不访问上游。", "categories", Type.Object({}));
	register("list_files", "手册文件", "分页列文件,默认30份;pages是索引最大页号,非物理总页数。", "files", Type.Object({
		category, cursor,
		file: Type.Optional(Type.String()), model_no: Type.Optional(Type.String()),
		kind: Type.Optional(Type.Union([Type.Literal("pdf"), Type.Literal("md")])),
		limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
	}));
	register("status", "手册状态", "只读索引规模与OCR最近真实调用,不探测模型或服务。", "status", Type.Object({}));

	pi.registerTool({
		name: "pdf_rag_render_page", label: "手册页图",
		description: "本地按需渲染PDF曲线/封装/原理图,不调用OCR;clip为归一化[x0,y0,x1,y1]。",
		annotations: { readOnlyHint: true },
		parameters: Type.Object({ file, page: Type.Integer({ minimum: 1 }), expected_md5,
			clip: Type.Optional(Type.Array(Type.Number(), { minItems: 4, maxItems: 4 })),
			max_size: Type.Optional(Type.Integer({ minimum: 256, maximum: 2400 })),
		}),
		async execute(_id, params) {
			const response = await request("render", { ...params, clip: params.clip ? JSON.stringify(params.clip) : undefined });
			const metadata = JSON.parse(response.headers.get("x-pdf-rag-metadata") ?? "{}");
			const data = Buffer.from(await response.arrayBuffer()).toString("base64");
			return { content: [
				{ type: "text", text: JSON.stringify(metadata) },
				{ type: "image", data, mimeType: "image/jpeg" },
			], details: metadata };
		},
	});
}
