# 无模型通用文档解析与证据定位

新入口 backend/document_contract.py 独立于原 PDF/Markdown Reader、索引表和 HTTP/MCP 契约。只解析本地、来源获许可的普通文件，不发送模型请求、不执行文档脚本、不抓取外链。调用者负责存储根权限与分类、来源许可、事务提交和并发资源限制。

## Python 接口

    from backend.document_contract import (
        SUPPORTED_SUFFIXES, DocumentError, parser_version_for_format,
        iter_document, read_locator,
    )

    rows = iter_document("/authorized/source.epub", max_chars=1200)
    # 应流式消费到临时 staging，并且只在迭代正常终止后提交。
    # 出错/源变动/迭代截断时舍弃 staging。
    for row in rows:
        if row["type"] == "document":
            store_header(row)      # 伪代码
        elif row["type"] == "block":
            store_block(row)       # 伪代码
        else:
            store_diagnostic(row)  # navigation / warning

    evidence = read_locator("/authorized/source.epub", saved_locator)

- SUPPORTED_SUFFIXES 是含点后缀集合：.pdf、.md、.markdown、.txt、.epub、.html、.htm、.xhtml。
- parser_version_for_format(fmt) 返回对应 parser contract 指纹，供增量索引版本比较；fmt 取 pdf/md/txt/epub/html。PDF 指纹包括 PyMuPDF binding 版本。max_chars 单独参与版本 ID；调整 parser、规范化、分块、章回推断规则时应升级指纹。
- iter_document 首条 document 记录包含 title、format、metadata、source_sha256/source_md5、source_bytes、parser_version、page_basis、max_chars；已知总单元数时 total_units（EPUB 另有 spine_count）。metadata 取原件提供的书目/版面元数据，不证明实际版权或作品关系。
- 其他独立行 type=navigation/warning 是可持久化的诊断与目录，不是正文块；不可把 warning 当成成功文本。
- block 包含 text、kind、heading_path、toc_path、language、locator；脚注、章节推断可附 note、chapter_hint、chapter_hint_source 等信息。链接记录来自父语义块（links_scope=parent_semantic_block），并非每条链接恰在当前裁剪块内。章回推断为候选线索，不是出版社目录真值。
- max_chars 是 Unicode 字符数（默认1200，1–32768）而非字节或 token。切分优先段落/换行/句末与空格，保证块不超预算；无 overlap，留下精确区间，纯空白块不入检索。新格式无向量依赖，可用 FTS-only 索引。
- DocumentError 继承 ValueError，code 可诊断 SOURCE_CHANGED、LOCATOR_VERSION_MISMATCH、INVALID_LOCATOR、DOCUMENT_TOO_LARGE、DOCUMENT_ENCRYPTED、DOCUMENT_ENCODING_INVALID、UNSUPPORTED_FORMAT、INVALID_DOCUMENT_CONFIG、DOCUMENT_UNREADABLE。

## 单元与引用

| format | page_basis | spine_index 语义（均1基） |
|---|---|---|
| pdf | physical | 原 PDF 物理页；本入口仅原生 text，不触发 OCR 或表格模型 |
| md | h1_section | 现有 doc_utils.md_pages_from_text 清理与一级标题划节，保留原语义 |
| epub | epub_spine | OPF spine 中项的出现次序（重复成员是不同阅读位置） |
| html | html_document | 原静态 HTML 文件作为一个单元 |
| txt | text_segment | 空行或 64Ki Unicode 字符安全界限切出的有序文本单元 |

locator 绑定 source_sha256、source_md5、parser_version、format、page_basis、member、spine_index、block_index（单元内1基）、fragment、normalized_start、normalized_end、text_sha256、max_chars。EPUB 可有 anchors，PDF 可有 physical_page。单文件 member=document；EPUB member 为容器内成员名。区间左闭右开，是单元内规范化文本的 Unicode 字符位置。EPUB/HTML 使用语义块间两个换行的确定性表示；MD 清理后节文本与经清理的现有读节一致；PDF 为 native page.get_text("text").strip()，**不等于旧 Reader 在 OCR/表格情况下的文本**。这不是字节偏移、CFI 或坐标。图像/无原生文字单元返回 warning，不触发 OCR。不要重新解释旧 API 的 physical/h1_section 或替换已有索引 UID。

read_locator 先核验原件双摘要与 parser/version/basis/chunk 参数，再重放对应 adapter + chunker，要求保存的完整 dict 与当前实际定位完全相同；任何版本漂移/位置/文字哈希不符均拒绝返回。返回的是来源的确定性规范化文本，而非原始字节、生成摘要或未经核验的索引片段。不能把用户提交的 member/fragment 当作文件路径、URL 或命令。传入 path 必须由调用者按已授权来源映射得到。

## 资源和安全边界

先复制到私有临时普通文件，同时计算 SHA-256/MD5；只解析该快照，完成前再次校验原路径 stat。拒绝最终路径符号链接及非普通文件，检查打开/复制/消费期间的文件身份。snapshot 源上限256MiB，MD/HTML独立16MiB限制；EPUB额外限制 ZIP 元数据区8MiB、展开总量512MiB、成员16MiB、条目15000、压缩比500、XML/HTML树深度/节点上限并拒绝绝对/穿越/重复路径、symlink、加密 ZIP、多磁盘/ZIP64。XML 不加载 DTD/实体，拒绝内部实体；普通字体混淆不解码，不读取受保护正文、未知加密或 rights.xml。静态解析器不执行 HTML/JS/ActiveX、拒绝外部抓取。TXT 支持 UTF-8/BOM UTF-16/32，HTML 支持 UTF-8/16；无静默解码替换。

PDF 按页、EPUB 按 spine、TXT 按段迭代，避免整个书正文驻留；MD 仍用已有整文件及页列表（上限16MiB）以确保 h1_section 兼容。EPUB/HTML 仍需在内存建立当前有界树；PDF 底层原生提取也不是抗所有恶意输入的安全沙箱。进程 CPU、RSS 和总并发限制由执行器补充。超限、加密、解析错误必须回滚 staging，不能据此误删原索引。128KiB 结构记录元数据上限避免病态标题/链接被每个 chunk 大量复制；最多100万定位单元、PDF页数10万。

当前 read_locator 为保证严格一致重新复制和重放到目标块；后续可添加按原件摘要及 parser 指纹绑定的持久化 sidecar、按 member/页 seek/cache，但不可跳过哈希校验或把 derived location 当原件引用。原生 EPUB3 合成 fixture 通过；实际 Gutenberg EPUB 实验是 EPUB2。固定版 EPUB/SVG 图书、复杂 CSS/表格、HTML5 全兼容、排版视觉预览、CFI、FB2/CHM、扫描图像 OCR 不在本次实现。旧 ingest/Reader 不自动扩大扫描范围，需由新 collection 入口显式接入。

## 测试

    python -m unittest -v tests.documents.test_document_contract

测试无网络、无模型、使用临时合成夹具；包括旧 Markdown 节偏移、PDF 物理页/无文字页、EPUB2/3 目录与 spine/脚注、HTML/TXT、章节推断、长度、版本和定位篡改、原件改动、ZIP 资源/路径/加密/实体及格式/编码/元数据限制。
