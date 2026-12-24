/** pi 原生适配：手册用 /api/v2，商城用 /api/providers，只有导入会写入。 */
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

function jsonResult(text: string) {
	return { content: [{ type: "text" as const, text }], details: JSON.parse(text) };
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

type ManualTool = "archive_options" | "provider_preview" | "provider_import";
const pathId = /^(?!\.{1,2}$)[A-Za-z0-9._~-]+$/;
const documentId = /^[0-9a-f]{64}$/;
const archiveId = /^[A-Za-z0-9_-]{0,48}$/;
const archiveChoice = (description: string) => Type.Optional(Type.String({
	pattern: archiveId.source, maxLength: 48, default: "", description,
}));
const archiveOptions = {
	limit: limit(50),
	cursor: Type.Optional(Type.String({ default: "", maxLength: 4096, description: "上一批归档分类的 next_cursor" })),
};
const archiveDocument = {
	provider: Type.String({ pattern: pathId.source, description: "list_providers 返回的名称" }),
	product_id: Type.String({ pattern: pathId.source, description: "确切商品编号，非型号" }),
	document_id: Type.String({ pattern: documentId.source, description: "provider_documents 返回的 64 位小写十六进制附件 ID，不能传 URL" }),
	location: archiveChoice("archive_options 的 locations 中的位置 ID，留空用默认位置"),
	category: archiveChoice("archive_options 的 categories[].id，非分类名称或路径"),
};

function checkedId(value: unknown, pattern: RegExp, field: string) {
	if (typeof value !== "string" || !pattern.test(value)) throw new Error(`PDF-RAG ${field} 参数无效`);
	return value;
}

// 归档凭据只可用于这三个固定端点；不把工具参数整体交给通用查询串构造器。
function manualUrl(name: ManualTool, params: Record<string, unknown>, headers: Record<string, string>) {
	if (!/^https?:\/\/[^/\\?#@\s]+$/i.test(BASE) || !URL.canParse(BASE)) {
		throw new Error("PDF-RAG 归档需要不含凭据、路径或查询参数的 HTTP(S) 服务地址");
	}
	const fields = name === "archive_options" ? archiveOptions : archiveDocument;
	if (!params || typeof params !== "object" || Array.isArray(params) || Object.keys(params).some(key => !Object.hasOwn(fields, key))) {
		throw new Error("PDF-RAG 不支持的归档参数");
	}
	if (name === "archive_options") {
		const { limit = 50, cursor = "" } = params;
		if (typeof limit !== "number" || !Number.isInteger(limit) || limit < 1 || limit > 100 ||
			typeof cursor !== "string" || cursor.length > 4096) throw new Error("PDF-RAG 归档分页参数无效");
		return url("/api/providers/archive-options", { limit, cursor });
	}
	const { location = "", category = "" } = params;
	const source = checkedId(params.provider, pathId, "provider");
	const product = checkedId(params.product_id, pathId, "product_id");
	const document = checkedId(params.document_id, documentId, "document_id");
	const target = checkedId(location, archiveId, "location");
	const group = checkedId(category, archiveId, "category");
	if (target) headers["X-Archive-Location"] = target;
	if (group) headers["X-Archive-Category"] = group;
	const action = name === "provider_import" ? "import" : "archive";
	return `${BASE}/api/providers/${source}/products/${product}/${action}/${document}`;
}

function manualTokenHeader() {
	// 仅显式配置时兼容旧 X-Admin-Token；不采用服务响应或工具参数指定的头。
	const header = process.env.PDF_RAG_MANUAL_TOKEN_HEADER || "X-Manual-Token";
	if (header.length > 64 || !/^X-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/i.test(header) ||
		/^x-(?:archive|forwarded|original|http|mcp)-/i.test(header) ||
		/^x-(?:real-ip|request-id|rewrite-url|method-override|requested-with)$/i.test(header)) {
		throw new Error("PDF_RAG_MANUAL_TOKEN_HEADER 配置无效");
	}
	return header;
}

const manualErrors = new Set([
	"MANUAL_FORBIDDEN", "MANUAL_ACCESS_UNAVAILABLE", "ARCHIVE_RULES_UNAVAILABLE", "INGEST_BUSY",
	"DOCUMENT_IMPORT_FAILED", "INVALID_ARGUMENT", "INVALID_CURSOR", "STALE_CURSOR", "RESPONSE_TOO_LARGE",
	"PROVIDER_RATE_LIMITED",
]);

const manualFields: Record<ManualTool, readonly string[]> = {
	archive_options: ["schema_version", "default_location", "locations", "categories", "id", "primary", "secondary",
		"count", "total", "truncated", "next_cursor", "continuation", "type"],
	provider_preview: ["schema_version", "file", "warnings", "reused"],
	provider_import: ["schema_version", "ok", "provider", "product_id", "requested_product_id", "document_id", "file", "stored", "indexed",
		"ingest_started", "sha256", "bytes", "pages", "warnings", "pending_indexing"],
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const isTexts = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === "string");
const isInteger = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value);
const isBoolean = (value: unknown): value is boolean => typeof value === "boolean";
const isSha256 = (value: unknown): value is string => typeof value === "string" && documentId.test(value);
const isArchiveId = (value: unknown): value is string => isText(value) && archiveId.test(value);

function validOptions(body: Record<string, unknown>, limit: number) {
	const { categories, locations, count, total, truncated, next_cursor, continuation } = body;
	if (!isArchiveId(body.default_location) || !Array.isArray(locations) || locations.length > 100 ||
		!locations.every(isArchiveId) || new Set(locations).size !== locations.length || !locations.includes(body.default_location)) return false;
	if (!Array.isArray(categories) || categories.length > limit || count !== categories.length ||
		!isInteger(total) || total < categories.length || total > 2000 || !isBoolean(truncated)) return false;
	const ids = new Set<string>();
	for (const item of categories) {
		if (!isRecord(item) || !isArchiveId(item.id) || ids.has(item.id) ||
			typeof item.primary !== "string" || typeof item.secondary !== "string") return false;
		ids.add(item.id);
	}
	if (!truncated) return next_cursor === null && continuation == null;
	return categories.length > 0 && categories.length < total && isText(next_cursor) && next_cursor.length <= 4096 &&
		(continuation == null || (isRecord(continuation) && continuation.type === "cursor"));
}

function validManualResponse(name: ManualTool, body: unknown, params: Record<string, unknown>): boolean {
	if (!isRecord(body) || body.schema_version !== 2 || Object.hasOwn(body, "error")) return false;
	if (name === "archive_options") return validOptions(body, Number(params.limit ?? 50));
	if (!isText(body.file) || Array.from(body.file).length > 1024 || !/\.pdf$/i.test(body.file) || /[:\\\0]/.test(body.file) ||
		body.file.split("/").some(part => !part || part === "." || part === "..")) return false;
	if (name === "provider_preview") return isBoolean(body.reused) && isTexts(body.warnings);
	// 导入结果必须对应本次请求；立创商品号按服务端约定大写规范化。
	const product = (value: unknown) => typeof value === "string" && typeof params.product_id === "string" &&
		(body.requested_product_id !== undefined ? body.requested_product_id === params.product_id && !!value.trim()
            : params.provider === "lcsc" ? value.toUpperCase() === params.product_id.toUpperCase() : value === params.product_id);
	return body.ok === true && body.provider === params.provider && product(body.product_id) &&
		body.document_id === params.document_id && isBoolean(body.stored) && isBoolean(body.indexed) &&
		isBoolean(body.ingest_started) && isSha256(body.sha256) && isInteger(body.bytes) && body.bytes > 0 &&
		(body.pages === undefined || (isInteger(body.pages) && body.pages > 0)) &&
		(body.warnings === undefined || isTexts(body.warnings)) &&
		(body.pending_indexing === undefined || isBoolean(body.pending_indexing)) &&
		!(body.pending_indexing === true && body.ingest_started);
}

function hasCredentialEcho(value: unknown, token: string, known: ReadonlySet<string>): boolean {
	if (typeof value === "string") return value.includes(token);
	if (Array.isArray(value)) return value.some(item => hasCredentialEcho(item, token, known));
	if (isRecord(value)) return Object.entries(value).some(([key, item]) =>
		(known.has(key) ? false : key.includes(token)) || hasCredentialEcho(item, token, known));
	return false;
}

async function manualRequest(name: ManualTool, params: Record<string, unknown>) {
	const headers: Record<string, string> = {};
	const endpoint = manualUrl(name, params, headers);
	const token = process.env.PDF_RAG_MANUAL_TOKEN;
	if (token) {
		if (/[^\x20-\x7e]|,/.test(token) || token.trim() !== token) throw new Error("PDF_RAG_MANUAL_TOKEN 配置无效");
		headers[manualTokenHeader()] = token;
	}
	let response: Response;
	try {
		response = await fetch(endpoint, {
			method: name === "provider_import" ? "POST" : "GET", headers, redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS),
		});
	} catch {
		throw new Error("PDF-RAG 归档请求失败；如已发起导入，请先核对本地绑定，不要自动重试。");
	}
	if (response.status !== 200) {
		let code = "";
		try {
			const body: unknown = await response.json();
			const candidate = isRecord(body) && isRecord(body.error) ? body.error.code : undefined;
			if (isText(candidate) && manualErrors.has(candidate) && (!token || !candidate.includes(token))) code = candidate;
		} catch { /* 仅保留已知错误码，不向宿主转述远端正文。 */ }
		throw new Error(`PDF-RAG HTTP ${response.status}${code ? `: ${code}` : ""}`);
	}
	try {
		const text = await response.text();
		const result = jsonResult(text);
		if (!validManualResponse(name, result.details, params)) throw new Error();
		// 跳过已知固定字段名，只检查字符串值及未知字段；JSON 解析同时处理转义回显。
		if (token && hasCredentialEcho(result.details, token, new Set(manualFields[name]))) throw new Error();
		return result;
	} catch {
		throw new Error("PDF-RAG 归档响应无效");
	}
}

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
				return jsonResult(await response.text());
			},
		});
	}

	function registerManual(name: ManualTool, label: string, description: string) {
		const options = name === "archive_options";
		pi.registerTool({
			name: `pdf_rag_${name}`, label, description,
			parameters: Type.Object(options ? archiveOptions : archiveDocument, { additionalProperties: false }),
			annotations: { readOnlyHint: name !== "provider_import", openWorldHint: !options },
			async execute(_id, params) {
				return manualRequest(name, params);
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

	register("list_providers", "元器件数据源", "列出数据源、启用状态、能力和顶层 manual_access（手册访问模式、头名和可用性），不探测上游。",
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
	registerManual("archive_options", "手册归档选项", "本地只读，列出归档位置和分类 ID。仅 categories 分页，每页重复 default_location 和 locations。");
	registerManual("provider_preview", "手册归档预览", "只读，可能联网。按确切商品和附件 ID 预览归档目标；不会导入，不能传 URL。");
	registerManual("provider_import", "导入商城手册", "明确要求入库时下载或复用选中手册，按需启动索引。可直接使用默认归档；ingest_started 不代表 indexed。");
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
