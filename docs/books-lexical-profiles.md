# Books 自然问句和可选小词典 profile

## 1. 明确选择 natural，不自动改为宽检索

默认仍是原 Books v1 + match=all（AND），原 match=any（OR）和排序、安全验证契约保持不变。用户对开放式问句可显式使用 natural（与 any 相同的受限 OR + BM25 排序），并明确限制 root/source/category/doc_id/file。它**不是新的模型、语义检索、自动意图分类、重排序或自适应候选扩池**。不放宽用户传入范围，不根据失败自动重新搜索，不改变候选池、top_k、per-doc cap，不把索引 snippet 当原件。结果仍以 books_read / read 验证原件。

CLI：

    python -m backend.books --registry /path/books.json --collection books search '熱傳導的原理是什麼' --match natural --category physics

MCP books_search 参数：

    {"query":"熱傳導的原理是什麼","match":"natural","category":["physics"]}

返回 match=natural（实际排名、候选和范围与同一查询 match=any 一致）；自然问句可能仅有部分词命中，必须结合原文证据，不能宣称精确术语匹配。技术条件使用 all 或独立精确核验。已有 CLI/MCP 不传 match 的行为不变。所有 Books 检索依然完全离线，无模型、无网络访问。

## 2. word-dict-v1 可选实验分库

真实79条 T2Reranking自然问句消融仅表明词法 profile 能减少该样本 FTS 体积，未证明质量提升、非劣或查询延迟改善。探索性词-only ANY 的 recall/nDCG 不低于 selective bigram 的均值，因此提供更简单的确定性 **词+单字** profile，暂不加入选择性 bigram、词干、繁简、ID/unit等未经安全和独立质量验证的别名行为。

该 profile 不要作为现有库默认替代。尤其长词中的单字、词内子串、词典未登录专名、书名和混合技术实体会因为词界错分或查询上下文不同而漏检；查询精确词/未知单字可命中，词界内字面需求请保留原 v1 集合或独立原文核验。两库可以配置同一授权 source root，但每库须独立 index_dir。

步骤：

1. 操作员准备自己获许可的纯 UTF-8 字典文件，每行仅一个 CJK词（2–32个规范化字符，LF/CRLF 皆可，空行跳过；无 BOM、频率/POS列、注释、控制字符或多词行）：

       自然语言
       计算机
       热传导
       红楼梦

   不内置/下载字典，不依赖 Jieba。最大4 MiB、最多150000不同词，NFKC+casefold 后重复或不合格词报错。路径应为绝对普通文件、非符号链接，且位于**所有配置的 source roots 和 index dirs 之外**；禁止把字典文件误当作语料。取精确字节 SHA-256：

       sha256sum /absolute/operator/words.txt

2. 在 registry 新增单独 collection。已有 v1 省略 lexicon（或显式 kind=v1 无其它字段），合同哈希与既有版本完全相同；词典库的 ingest_profile 示例：

       {
         "id": "books-words",
         "index_dir": "/absolute/index/books-words",
         "roots": [{"id":"local","path":"/absolute/books","source":"local"}],
         "ingest_profile": {
           "lexicon": {
             "kind":"word-dict-v1",
             "dictionary_path":"/absolute/operator/words.txt",
             "sha256":"<lowercase 64 hex from sha256sum>"
           }
         },
         "query_profile":{"mode":"fts","rerank":false}
       }

   这是 registry 的 collections 数组中的独立对象；registry schema_version=1。

3. 通过现有 CLI 执行 index（指定 file 或显式 scan）；查询须选择正确 collection：

       python -m backend.books --registry /path/books.json --collection books-words index --root local --file a.txt
       python -m backend.books --registry /path/books.json --collection books-words search '自然语言 如何研究' --match natural

   只有加载的 collection 字典才读取并严格校验（未选择的配置仍检查结构与路径范围）。读取以 no-follow目录描述符打开普通文件，限制字节、前后stat、核对哈希；加载后词表不可变，从而该进程始终用同一版。字典变更后重新加载且哈希不符拒绝使用；即使更新registry哈希，旧数据库 contract 也拒绝打开。字典profile合同包含 tokenizer算法版本、字典SHA-256、Unicode数据库版本；变更任何一项意味着新 index_dir 并重新索引，而**不是在原表混合词法**。不存在 v1 的静默自动回退，需用户显式切换到原 v1 collection。

词法算法：按照 v1 的 NFKC+casefold 拆分 CJK / 非CJK 字词，在连续 CJK run 中采用词典最长前缀匹配，已知词编码为独立词token，未匹配单字为单字token；非CJK alnum token 延续原 v1 规则。未加入选择性/全量 bigram，以减少结构重复；最长匹配不使用模型、词频或统计分词。原始文档文本、locator、源SHA/MD5、parser/chunk版本和读回算法均未改。

## 3. 验证与未来门槛

    python -m unittest tests.books.test_lexical_profiles tests.books.test_books tests.books.test_mcp tests.books.test_lexical_profiles

新测试覆盖 v1 hash 公式兼容、自然match与any排名相同、指定范围/预算/空结果的原契约、源修改后的拒绝及 locator回读、真实 CLI 和 stdio MCP、词典哈希错误/非法格式/不安全路径/越界以及不同profile旧index拒绝读取与覆盖。没有在本次新profile上执行完整真实T2基准端到端；此前消融为独立 lexical harness，不能证明生产召回或扫描性能。建议在新库试运行后用合法冻结 OOV/单字/专名、词界冲突、中文长期书籍及中英源码/技术资料 qrels 对照 v1，关注 recall@k、严格证据正确率、磁盘/峰值RSS、建库和冷热查询。不要把自然问句 OR 和词典profile捆绑成默认；不通过门槛时保留v1及显式 natural即可。
