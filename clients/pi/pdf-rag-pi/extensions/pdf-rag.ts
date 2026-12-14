/** pi 原生适配：只发 GET，手册用 /api/v2，商城用 /api/providers。 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

const BASE = (process.env.PDF_RAG_URL ?? "http://127.0.0.1:8100").replace(/\/+$/, "");
const TIMEOUT_MS = Number(process.env.PDF_RAG_TIMEOUT_MS ?? 30000);

function url(path: string, params: Record<string, unknown>) {
	const query = { ...params };
	// 仅移除实际嵌入路径的字段。resolve-part 的 provider 是查询参数。
	const route = path.replace(/\{(provider|product_id)\}/g, (_match, key: string) => {
		const value = query[key];
		delete query[key];
		return encodeURIComponent(String(value ?? ""));
	});
	const qs = new URLSearchParams();
	for (const [key, value] of Object.entries(query)) {
		if (key === "clip" && Array.isArray(value)) {
			qs.set(key, JSON.stringify(value));
		} else if (Array.isArray(value)) {
			if (key === "files" && value.length === 0) qs.set(key, "");
			for (const item of value) qs.append(key, String(item));
		} else if (value !== undefined && value !== null && value !== "") {
			qs.set(key, String(value));
		}
	}
	return `${BASE}${route}${qs.size ? `?${qs}` : ""}`;
}

async function request(path: string, params: Record<string, unknown>) {
	const response = await fetch(url(path, params), { signal: AbortSignal.timeout(TIMEOUT_MS) });
	if (!response.ok) {
		const body = await response.text();
		const hint = response.status === 409 && /"code"\s*:\s*"SOURCE_CHANGED"/.test(body)
			? " 原件已变更，请重索引后重新检索，不要混引不同版本。" : "";
		throw new Error(`PDF-RAG HTTP ${response.status}: ${body.slice(0, 1000)}${hint}`);
	}
	return response;
}

const query = Type.String({ minLength: 1, maxLength: 200, description: "问题或关键词" });
const partQuery = Type.String({ minLength: 1, maxLength: 200, description: "型号或商品编号" });
const category = Type.Optional(Type.String({ description: "索引类别或子路径" }));
const manufacturer = Type.Optional(Type.String({ default: "", description: "原厂、别名或现厂家精确匹配" }));
const fileFilter = Type.Optional(Type.String({ description: "路径字面子串" }));
const file = Type.String({ minLength: 1, description: "命中的库内相对路径" });
const files = Type.Optional(Type.Array(Type.String({ minLength: 1, maxLength: 1024 }), {
	maxItems: 50, description: "精确路径；省略不限，[] 零命中",
}));
const modes = [Type.Literal("fts"), Type.Literal("mixed"), Type.Literal("vector"), Type.Literal("auto")];
const mode = (value: "mixed" | "fts") => Type.Optional(Type.Union(modes, {
	default: value, description: "全文/混合/向量/自动；auto 返回 strategy，可能请求查询向量",
}));
const structured = Type.Optional(Type.Boolean({ default: false, description: "实验性实体扩展，不代替原文" }));
const expected_md5 = Type.Optional(Type.String({
	pattern: "^(?:[0-9a-fA-F]{32})?$", description: "同一原件的 snippet_ref.index_md5 或 grep 页的 index_md5",
}));
const cursor = Type.Optional(Type.String({ maxLength: 4096, description: "上次的 next_cursor，保持其他条件不变" }));
const max_chars = Type.Optional(Type.Union([Type.Literal(0), Type.Integer({ minimum: 256, maximum: 12000 })], {
	default: 0, description: "整次字符预算；0 用服务配置",
}));
const readOptions = { max_chars, cursor, expected_md5 };
const limit = (value: number, maximum = 100) => Type.Optional(Type.Integer({
	minimum: 1, maximum, default: value, description: "每批条数",
}));
const provider = Type.String({ minLength: 1, description: "list_providers 返回的名称" });
const product_id = Type.String({ minLength: 1, description: "确切商品编号，非型号" });
const page = Type.Optional(Type.Integer({ minimum: 1, maximum: 150, default: 1, description: "商城页码" }));
const sort = Type.Optional(Type.Union([0, 1, 2, 6, 8, 9].map((n) => Type.Literal(n)), {
	default: 0, description: "0 综合，1/2 价格升/降，6 销量，8/9 库存降/升",
}));
const filterValue = Type.String({ minLength: 1, maxLength: 200 });
const price = (description: string) => Type.Optional(Type.String({
	maxLength: 32, pattern: "^(?:[0-9]+(?:\\.[0-9]+)?|\\.[0-9]+)?$", description,
}));

export default function pdfRagExtension(pi: ExtensionAPI) {
	function register(name: string, label: string, description: string, path: string,
		access: "local" | "upstream", parameters: ReturnType<typeof Type.Object>) {
		const annotations = { readOnlyHint: true, openWorldHint: access === "upstream" };
		pi.registerTool({
			name: `pdf_rag_${name}`, label, description, parameters, annotations,
			async execute(_id, params) {
				const response = await request(path, params);
				if (name === "render_page") {
					const metadata = JSON.parse(response.headers.get("x-pdf-rag-metadata") ?? "{}");
					const data = Buffer.from(await response.arrayBuffer()).toString("base64");
					return { content: [
						{ type: "text", text: JSON.stringify(metadata) },
						{ type: "image", data, mimeType: "image/jpeg" },
					], details: metadata };
				}
				const text = await response.text();
				return { content: [{ type: "text", text }], details: JSON.parse(text) };
			},
		});
	}

	register("search", "手册检索", "探索候选页，默认混合检索和重排，可能联网。本地用 fts 且 rerank=false；截断后缩小范围，命中后用 read_page。",
		"/api/v2/search", "upstream", Type.Object({
			query, category, manufacturer, file: fileFilter, files,
			top_k: Type.Optional(Type.Integer({ minimum: 1, maximum: 20, default: 5, description: "返回条数" })),
			max_per_doc: Type.Optional(Type.Integer({ minimum: 0, maximum: 20, default: 0, description: "单文件上限；0 用服务配置" })),
			mode: mode("mixed"), structured,
			rerank: Type.Optional(Type.Union([Type.Boolean(), Type.Null()], {
				default: null, description: "省略时 auto 动态决定，其他模式开启；显式值优先",
			})),
			detail: Type.Optional(Type.Union([Type.Literal("compact"), Type.Literal("standard"), Type.Literal("debug")], {
				default: "standard", description: "精简片段/标准含评分和计时/调试含检索诊断",
			})),
		}));
	register("grep", "手册精确查找", "本地索引按页查找。AT+MODE 用 literal，VDD_IO 用 symbol；用 read_page 核对。",
		"/api/v2/grep", "local", Type.Object({
			pattern: Type.String({ minLength: 1, maxLength: 300, description: "原文、符号或正则" }), category, manufacturer, file: fileFilter, files, cursor,
			max_hits: Type.Optional(Type.Integer({ minimum: 1, maximum: 100, default: 20, description: "命中页数上限" })),
			context: Type.Optional(Type.Integer({ minimum: 0, maximum: 500, default: 60, description: "匹配前后字符数" })),
			match_mode: Type.Optional(Type.Union([Type.Literal("regex"), Type.Literal("literal"), Type.Literal("symbol")], {
				default: "regex", description: "正则/字面串/符号（下划线与空白等价）",
			})),
			flex_separator: Type.Optional(Type.Boolean({ default: true, description: "仅 regex：下划线与空白等价" })),
		}));
	register("resolve_part", "元器件识别", "按型号或商品号找手册。exact 不代表手册唯一；看 manual_resolution，确认后用 find_evidence。",
		"/api/v2/resolve-part", "upstream", Type.Object({
			query: partQuery, provider: Type.Optional(Type.String({ description: "留空仅本地；指定才联网" })), limit: limit(20, 30),
		}));
	register("find_evidence", "手册证据", "默认本地全文查证据，仅核验版本和页号。MANUAL_AMBIGUOUS 时核对 manuals，指定一份 files 重查。",
		"/api/v2/evidence", "upstream", Type.Object({
			query, model_no: Type.Optional(Type.String({ description: "确切型号，与文件和类别取交集" })), category, manufacturer, files,
			top_k: Type.Optional(Type.Integer({ minimum: 1, maximum: 5, default: 3, description: "证据条数" })),
			include_context: Type.Optional(Type.Boolean({ default: false, description: "回读命中及相邻页，可能联网 OCR；看 snippet_match" })),
			mode: mode("fts"), rerank: Type.Optional(Type.Boolean({ default: false, description: "含 auto 在内默认不重排，仍可能用向量" })), structured,
		}));

	register("read_page", "手册读页", "回读 PDF 物理页或 Markdown 一级标题页，可能联网 OCR。跨页表格用 read_pages。",
		"/api/v2/page", "upstream", Type.Object({
			file, page: Type.Integer({ minimum: 1, maximum: 1000000, description: "从 1 开始" }), ...readOptions,
		}));
	register("read_pages", "手册多页", "连续或跳页核对上下文，可能联网 OCR。逐页检查 error，图表用 render_page。",
		"/api/v2/pages", "upstream", Type.Object({
			file, pages: Type.String({ minLength: 1, description: "如 1,3-5，最多 50 页" }), ...readOptions,
		}));
	register("read_section", "手册章节", "按目录回读章节，可能联网 OCR。PDF 共享页可能含相邻节，标识失效重取目录。",
		"/api/v2/section", "upstream", Type.Object({
			file, section_id: Type.String({ minLength: 1, description: "取自 get_outline" }), ...readOptions,
		}));
	register("get_outline", "手册目录", "取 PDF 书签或 Markdown 标题，section_id 传给 read_section；无目录用 grep。",
		"/api/v2/outline", "local", Type.Object({
			file, cursor, limit: limit(60),
			max_level: Type.Optional(Type.Integer({ minimum: 1, maximum: 6, default: 2, description: "目录深度" })),
		}));
	register("render_page", "手册页图", "本地查看 PDF 曲线、封装或原理图。返回元数据和原生 JPEG，不调用 OCR。",
		"/api/v2/render", "local", Type.Object({
			file, page: Type.Integer({ minimum: 1, description: "PDF 物理页" }), expected_md5,
			clip: Type.Optional(Type.Array(Type.Number({ minimum: 0, maximum: 1 }), {
				minItems: 4, maxItems: 4, description: "归一化 [x0,y0,x1,y1]，左上至右下",
			})),
			max_size: Type.Optional(Type.Integer({ minimum: 256, maximum: 2400, default: 1600, description: "最长边像素" })),
		}));
	register("list_categories", "手册分类", "列出已索引类别和子类，用 category 缩小检索范围。",
		"/api/v2/categories", "local", Type.Object({}));
	register("list_files", "手册文件", "列出已索引路径供 files 筛选。pages 是索引最大页号，不是原件总页数。",
		"/api/v2/files", "local", Type.Object({
			category, manufacturer, cursor, file: fileFilter, model_no: Type.Optional(Type.String({ description: "型号子串" })), limit: limit(30),
			kind: Type.Optional(Type.Union([Type.Literal(""), Type.Literal("pdf"), Type.Literal("md")], { description: "文档格式；空为不限" })),
		}));
	register("status", "手册状态", "比较源文件和索引覆盖，查看最近 OCR 状态，不探测上游。",
		"/api/v2/status", "local", Type.Object({}));

	register("list_providers", "元器件数据源", "列出数据源、启用状态和能力，不探测上游。",
		"/api/providers", "local", Type.Object({}));
	register("provider_search", "元器件搜索", "联网搜索商品候选，确认商品编号后用 provider_part 查详情。",
		"/api/providers/{provider}/search", "upstream", Type.Object({
			provider, query: partQuery, limit: limit(30, 30), page, sort,
			stock: Type.Optional(Type.Boolean({ default: false, description: "仅看有库存商品" })),
		}));
	register("provider_part", "元器件详情", "联网读取指定商品参数；查附件和本地绑定用 provider_documents。",
		"/api/providers/{provider}/products/{product_id}", "upstream", Type.Object({
			provider, product_id, include_price: Type.Optional(Type.Boolean({ default: true, description: "附查阶梯价和库存" })),
		}));
	register("provider_documents", "元器件手册", "默认联网列出商城附件和本地绑定，不访问原厂、不下载。external=true 仅标明链接来源；用已索引路径查证据。",
		"/api/providers/{provider}/products/{product_id}/documents", "upstream", Type.Object({
			provider, product_id, local_only: Type.Optional(Type.Boolean({ default: false, description: "仅查本地绑定，不联网" })),
			kind: Type.Optional(Type.Union([Type.Literal("all"), Type.Literal("spec"), Type.Literal("cert")], {
				default: "all", description: "全部/规格书/证书",
			})),
		}));
	register("provider_catalogs", "商城分类", "联网查商城分类，将 catalog_id 传给 provider_filter；本地手册分类用 list_categories。",
		"/api/providers/{provider}/catalogs", "upstream", Type.Object({
			provider, match: Type.Optional(Type.String({ maxLength: 200, description: "分类关键词" })),
			leaf: Type.Optional(Type.Boolean({ default: false, description: "只列末级分类" })), limit: limit(30), cursor,
		}));
	register("provider_filter", "商城筛选", "联网筛选商品，catalog_id 和 query 至少给一项。先用 facets=true 查筛选值。",
		"/api/providers/{provider}/filter", "upstream", Type.Object({
			provider, catalog_id: Type.Optional(Type.Integer({ minimum: 1, maximum: 2147483647, description: "商城分类 ID" })),
			query: Type.Optional(Type.String({ maxLength: 200, description: "商品关键词" })), limit: limit(10, 30), page, sort,
			preorder: Type.Optional(Type.Boolean({ default: false, description: "包含预订；默认仅现货" })),
			brands: Type.Optional(Type.Array(Type.Integer({ minimum: 1 }), { maxItems: 30, description: "品牌 ID 列表" })),
			packages: Type.Optional(Type.Array(filterValue, { maxItems: 30, description: "封装列表，保留名称内逗号" })),
			arrange: Type.Optional(Type.String({ maxLength: 200, description: "包装方式" })),
			params: Type.Optional(Type.Array(filterValue, { maxItems: 30, description: "筛选表达式，如 名称=值、名称>=阈值" })),
			min_price: price("最低单价字符串"), max_price: price("最高单价字符串"),
			facets: Type.Optional(Type.Boolean({ default: false, description: "返回可用筛选项" })),
		}));
}
