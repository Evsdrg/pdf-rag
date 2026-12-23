"""Bounded static EPUB/HTML structure adapter for document_contract.

No network, script execution or extraction of ZIP members onto disk.
The public document contract adds source snapshot validation and bounded chunks.
"""
from __future__ import annotations
import hashlib
import html.parser
import posixpath
import re
import stat
import struct
import zipfile
from dataclasses import dataclass, field
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree as ET

PARSER_VERSION = "epub-static-v1"
MAX_ZIP_BYTES = 256 * 1024 * 1024
MAX_UNPACKED_BYTES = 512 * 1024 * 1024
MAX_MEMBER_BYTES = 16 * 1024 * 1024
MAX_ENTRIES = 15000
MAX_CENTRAL_DIRECTORY_BYTES = 8 * 1024 * 1024
MAX_DEPTH = 100
MAX_NODES = 250000
MAX_COMPRESSION_RATIO = 500
FONT_OBFUSCATION = {"http://www.idpf.org/2008/embedding", "http://ns.adobe.com/pdf/enc#RC"}

class ParseError(ValueError):
    pass

def local(tag):
    return tag.rsplit("}", 1)[-1].rsplit(":", 1)[-1].lower()

def xml_children(node, tag):
    return [c for c in node if local(c.tag) == tag]

def xml_text(node):
    return " ".join("".join(node.itertext()).split())

def safe_name(name):
    if (not name or name.startswith("/") or "\\" in name or "\x00" in name
        or any(p in ("", ".", "..") for p in name.rstrip("/").split("/"))
        or re.match(r"^[A-Za-z]:", name)):
        raise ParseError(f"invalid archive path: {name!r}")
    return name.rstrip("/")

def href_target(base, href):
    """Resolve an archive-relative URI, or return None for an external/unsafe URI."""
    try:
        if any(ord(c) < 32 or ord(c) == 127 for c in href):
            return None
        uri = urlsplit(href)
        if uri.scheme or uri.netloc or uri.query:
            return None
        raw = unquote(uri.path, errors="strict")
        if (raw.startswith("/") or "\\" in raw or any(ord(c) < 32 or ord(c) == 127 for c in raw)
                or re.match(r"^[A-Za-z]:", raw)):
            return None
        path = posixpath.normpath(posixpath.join(posixpath.dirname(base), raw)) if raw else base
        if path in ("", ".", "..") or path.startswith("../"):
            return None
        safe_name(path)
        frag = unquote(uri.fragment, errors="strict")
        if any(ord(c) < 32 or ord(c) == 127 for c in frag):
            return None
        return path, frag
    except (ValueError, UnicodeError):
        return None

def decode_xml(raw):
    if raw.startswith((b"\xff\xfe", b"\xfe\xff")):
        return raw.decode("utf-16")
    if raw.startswith((b"\x00<", b"<\x00")):
        return raw.decode("utf-16-be" if raw.startswith(b"\x00<") else "utf-16-le")
    return raw.decode("utf-8-sig")

def safe_xml(raw):
    # Never fetch DTDs; reject declarations with internal subset/custom entities.
    # Legacy NCX commonly declares an external DTD, harmless when removed.
    s = decode_xml(raw)
    if re.search(r"<!ENTITY\b", s, re.I):
        raise ParseError("XML internal DTD/entity declarations unsupported")
    # Match only a declaration with no internal subset. Quotes permit > in URI.
    quoted = r"""(?:"[^"]*"|'[^']*')"""
    external = r"<!DOCTYPE\s+[\w:.-]+(?:\s+SYSTEM\s+" + quoted + r"|\s+PUBLIC\s+" + quoted + r"\s+" + quoted + r")?\s*>"
    s = re.sub(external, "", s, count=1, flags=re.I)
    if re.search(r"<!DOCTYPE\b", s, re.I):
        raise ParseError("XML internal DTD/entity declarations unsupported")
    try:
        root = ET.fromstring(s)
    except ET.ParseError as e:
        raise ParseError(f"invalid package/navigation XML: {e}") from e
    count = 0
    stack = [(root, 1)]
    while stack:
        node, depth = stack.pop()
        count += 1
        if count > MAX_NODES or depth > MAX_DEPTH:
            raise ParseError("XML tree budget exceeded")
        stack.extend((child,depth+1) for child in node)
    return root

def _preflight_zip(path):
    """Cap ZIP metadata before ZipFile materializes the central directory.

    EPUB is a small, single-disk ZIP here; ZIP64 is unnecessary under our
    source/member/entry limits and is intentionally rejected. A forged low
    entry count is still checked by SafeZip after reading the capped metadata.
    """
    with path.open("rb") as stream:
        stream.seek(0, 2)
        size = stream.tell()
        if size > MAX_ZIP_BYTES:
            raise ParseError("archive exceeds source size budget")
        start = max(0, size - (22 + 65535))
        stream.seek(start)
        tail = stream.read()
        pos = len(tail)
        while True:
            pos = tail.rfind(b"PK\x05\x06", 0, pos)
            if pos < 0:
                raise ParseError("ZIP end record missing")
            if pos + 22 <= len(tail):
                _, disk, cd_disk, disk_entries, entries, cd_size, cd_offset, comment_len = struct.unpack_from(
                    "<4s4H2LH", tail, pos)
                if pos + 22 + comment_len == len(tail):
                    break
        if disk or cd_disk or disk_entries != entries or entries > MAX_ENTRIES:
            raise ParseError("multi-disk ZIP or excessive archive entries")
        if (cd_size > MAX_CENTRAL_DIRECTORY_BYTES or cd_offset + cd_size > start + pos
                or entries == 0xffff or cd_size == 0xffffffff or cd_offset == 0xffffffff):
            raise ParseError("ZIP central directory exceeds budget")
        if start + pos >= 20:
            stream.seek(start + pos - 20)
            if stream.read(4) == b"PK\x06\x07":
                raise ParseError("ZIP64 archives are unsupported under the bounded EPUB profile")


class SafeZip:
    def __init__(self, z):
        self.z = z
        infos = z.infolist()
        if len(infos) > MAX_ENTRIES:
            raise ParseError("too many zip entries")
        seen, total = set(), 0
        self.members = {}
        for info in infos:
            if "\x00" in info.orig_filename:
                raise ParseError("NUL in archive filename")
            name = safe_name(info.filename)
            if name in seen:
                raise ParseError("duplicate ZIP path")
            seen.add(name)
            if info.flag_bits & 1:
                raise ParseError("encrypted ZIP entry")
            if stat.S_ISLNK(info.external_attr >> 16):
                raise ParseError("ZIP entry is a symlink")
            if info.is_dir():
                continue
            total += info.file_size
            if info.file_size > MAX_MEMBER_BYTES or total > MAX_UNPACKED_BYTES:
                raise ParseError("ZIP expanded size exceeds budget")
            if info.file_size > max(info.compress_size, 1) * MAX_COMPRESSION_RATIO:
                raise ParseError("ZIP compression ratio exceeds budget")
            self.members[name] = info
    def get(self, name):
        if name not in self.members:
            raise ParseError(f"missing archive member: {name}")
        with self.z.open(self.members[name]) as f:
            payload = f.read(MAX_MEMBER_BYTES + 1)
        if len(payload) != self.members[name].file_size or len(payload) > MAX_MEMBER_BYTES:
            raise ParseError("expanded member has unexpected size")
        return payload

VOID = set("area base br col embed hr img input link meta param source track wbr".split())
BLOCKS = set("address article aside blockquote caption dd details div dl dt figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section table tbody td th thead tr ul".split())
SEMANTIC = set("h1 h2 h3 h4 h5 h6 p li dt dd pre figcaption caption tr blockquote".split())
SKIP = set("head script style template iframe object embed svg audio video canvas form noscript".split())
SPACE = re.compile(r"[^\S\n]+")
HEAD = re.compile(r"^h([1-6])$")

@dataclass
class Node:
    tag: str
    attrs: dict[str, str] = field(default_factory=dict)
    child: list = field(default_factory=list)

class TreeParser(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("root")
        self.stack = [self.root]
        self.nodes = 1
    def add(self, tag, attrs, close):
        tag = local(tag)
        # Partial tolerance for common HTML optional end tags.
        if self.stack[-1].tag == "p" and tag in BLOCKS:
            self.stack.pop()
        if tag in {"li", "dt", "dd", "tr", "td", "th"} and self.stack[-1].tag == tag:
            self.stack.pop()
        self.nodes += 1
        if len(self.stack) > MAX_DEPTH or self.nodes > MAX_NODES:
            raise ParseError("HTML tree budget exceeded")
        n = Node(tag, {k.lower(): v or "" for k, v in attrs})
        self.stack[-1].child.append(n)
        if tag not in VOID and not close:
            self.stack.append(n)
    def handle_starttag(self, tag, attrs):
        self.add(tag, attrs, False)
    def handle_startendtag(self, tag, attrs):
        self.add(tag, attrs, True)
    def handle_endtag(self, tag):
        tag = local(tag)
        for i in range(len(self.stack)-1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                break
    def handle_data(self, data):
        if data:
            self.nodes += 1
            if self.nodes > MAX_NODES:
                raise ParseError("HTML tree budget exceeded")
            self.stack[-1].child.append(data)

def tree(raw, encoding=None):
    parser = TreeParser()
    parser.feed(raw.decode(encoding) if encoding else decode_xml(raw))
    parser.close()
    return parser.root

def nodes(n, tag=None):
    for c in n.child:
        if isinstance(c, Node):
            if tag is None or c.tag == tag:
                yield c
            yield from nodes(c, tag)

def ignored(n):
    return n.tag in SKIP or "hidden" in n.attrs or n.attrs.get("aria-hidden", "").lower() == "true"

def render(n, *, pre=False):
    if isinstance(n, str):
        return n
    if ignored(n):
        return ""
    if n.tag == "br":
        return "\n"
    if n.tag == "img":
        return n.attrs.get("alt", "")
    if n.tag == "rp":
        return ""
    if n.tag == "rt":
        return "(" + "".join(render(c) for c in n.child) + ")"
    if n.tag == "tr":
        return " | ".join(norm(render(c)) for c in n.child if isinstance(c, Node) and c.tag in {"td","th"})
    return "".join(render(c, pre=pre) for c in n.child)

def norm(s, pre=False):
    if pre:
        return s.strip("\r\n")
    pieces = [SPACE.sub(" ", ln).strip() for ln in s.replace("\r", "").split("\n")]
    return "\n".join(x for x in pieces if x)

def nav_epub3(z, filename):
    root = tree(z.get(filename))
    records = []
    def li_walk(ol, ancestors):
        for li in (c for c in ol.child if isinstance(c, Node) and c.tag == "li"):
            ref = next((c for c in li.child if isinstance(c,Node) and c.tag in ("a", "span")), None)
            label = norm(render(ref)) if ref else ""
            path = ancestors + ([label] if label else [])
            href = ref.attrs.get("href", "") if ref else ""
            target = href_target(filename, href) if href else None
            if label and target:
                records.append({"title":label,"path":path,"member":target[0],"fragment":target[1]})
            for child in li.child:
                if isinstance(child, Node) and child.tag == "ol":
                    li_walk(child, path)
    for n in nodes(root, "nav"):
        if "toc" not in (n.attrs.get("epub:type","")+" "+n.attrs.get("role","")).split() and n.attrs.get("role") != "doc-toc":
            continue
        for ol in (c for c in n.child if isinstance(c, Node) and c.tag == "ol"):
            li_walk(ol, [])
        break
    return records

def nav_epub2(z, filename):
    root = safe_xml(z.get(filename))
    records = []
    def walk(n, path, depth=0):
        if depth > MAX_DEPTH:
            raise ParseError("NCX nesting exceeds budget")
        for np in xml_children(n, "navpoint"):
            labels = xml_children(np, "navlabel")
            label = xml_text(labels[0]) if labels else ""
            ct = xml_children(np, "content")
            target = href_target(filename, ct[0].attrib.get("src", "")) if ct else None
            p = path + ([label] if label else [])
            if label and target:
                records.append({"title":label,"path":p,"member":target[0],"fragment":target[1]})
            walk(np, p, depth+1)
    for n in root.iter():
        if local(n.tag) == "navmap":
            walk(n, [])
            break
    return records

def refs(tree_items, filename):
    for n in tree_items:
        if isinstance(n, str) or ignored(n):
            continue
        if n.tag == "a" and n.attrs.get("href"):
            href = n.attrs["href"]
            target = href_target(filename, href)
            role = n.attrs.get("epub:type", n.attrs.get("role", ""))
            # External links are intentionally inert; no URL in output unless requested.
            record = {"label": norm(render(n)), "role":role, "external":target is None}
            if target:
                record.update(member=target[0], fragment=target[1])
            yield record
        yield from refs(n.child, filename)

def inner_ids(items):
    for n in items:
        if isinstance(n, Node) and not ignored(n):
            anchor = n.attrs.get("id") or (n.attrs.get("name","") if n.tag == "a" else "")
            if anchor:
                yield anchor
            yield from inner_ids(n.child)

def block_records(root, member, spine, linear, nav, doc_hash, default_language):
    """Emit deterministic blocks; one resource is held at once (not the whole EPUB)."""
    headings, active_toc, offset, idx = [], [], 0, 0
    empty_anchors = []
    mapping = {n["fragment"]: n["path"] for n in nav if n["member"] == member}
    active_toc = mapping.get("", [])
    activated = {""}
    def activate(anchor):
        nonlocal active_toc
        if anchor in mapping and anchor not in activated:
            active_toc = mapping[anchor]
            activated.add(anchor)
    def visit(n, ids=(), lang=default_language, note=False):
        nonlocal headings, offset, idx, active_toc
        if isinstance(n, str) or ignored(n):
            return
        aid = n.attrs.get("id") or (n.attrs.get("name","") if n.tag == "a" else "")
        path_ids = ids + ((aid,) if aid else ())
        role = n.attrs.get("epub:type","") + " " + n.attrs.get("role","")
        note = note or any(t in {"footnote","endnote","doc-footnote","doc-endnote"} for t in role.split())
        lang = n.attrs.get("xml:lang") or n.attrs.get("lang") or lang
        activate(aid)
        # A semantic block is emitted whole when it contains no nested structural block;
        # table rows remain single records with separators.
        nested = any(c.tag in BLOCKS for c in nodes(n))
        if n.tag == "tr" or (n.tag in SEMANTIC and not nested):
            yield make(n, [n], path_ids, lang, note)
            return
        pending = []
        def flush():
            if pending:
                record = make(n, pending[:], path_ids, lang, note)
                pending.clear()
                return record
            return None
        for c in n.child:
            if isinstance(c, Node) and (c.tag in BLOCKS or any(d.tag in BLOCKS for d in nodes(c))):
                item = flush()
                if item:
                    yield item
                yield from visit(c, path_ids, lang, note)
            else:
                pending.append(c)
        item = flush()
        if item:
            yield item
    def make(n, content, path_ids, lang, note):
        nonlocal headings, offset, idx, active_toc
        text = norm("".join(render(c) for c in content), pre=n.tag == "pre")
        current_ids = list(dict.fromkeys((*path_ids, *inner_ids(content))))
        if not text:
            for aid in current_ids:
                activate(aid)
            empty_anchors.extend(a for a in current_ids if a not in empty_anchors)
            return None
        anchor_ids = list(dict.fromkeys((*empty_anchors,*current_ids)))
        empty_anchors.clear()
        for aid in anchor_ids:
            activate(aid)
        m = HEAD.fullmatch(n.tag)
        if m:
            level = int(m[1])
            headings = [h for h in headings if h[0] < level] + [(level, text)]
        idx += 1
        start = offset
        offset += len(text) + 2  # normalized unit text is blocks joined by LF LF
        excerpt_hash = hashlib.sha256(text.encode()).hexdigest()
        return {"type":"block","kind":"heading" if m else "row" if n.tag=="tr" else
                "footnote" if note else n.tag if n.tag in SEMANTIC else "paragraph",
                "text":text,"language":lang,"note":note,"linear":linear,
                "heading_path":[h[1] for h in headings],"toc_path":active_toc,
                "links":list(refs(content,member)),
                "locator":{"source_sha256":doc_hash,"member":member,"spine_index":spine,
                           "block_index":idx,"fragment":anchor_ids[-1] if anchor_ids else "",
                           "anchors":anchor_ids,"normalized_start":start,"normalized_end":start+len(text),
                           "text_sha256":excerpt_hash,"parser_version":PARSER_VERSION}}
    body = next(nodes(root,"body"), root)
    # HTML's language is often declared on html, not body.
    outer = next(nodes(root,"html"), None)
    if outer:
        default_language = outer.attrs.get("xml:lang") or outer.attrs.get("lang") or default_language
    for r in visit(body, lang=default_language):
        if r:
            yield r

def parse_epub(path, sha, md5):
    _preflight_zip(path)
    with zipfile.ZipFile(path) as zf:
        z = SafeZip(zf)
        if z.get("mimetype") != b"application/epub+zip":
            raise ParseError("unexpected EPUB mimetype")
        container = safe_xml(z.get("META-INF/container.xml"))
        roots = [n.attrib.get("full-path", "") for n in container.iter()
                 if local(n.tag)=="rootfile" and n.attrib.get("media-type")=="application/oebps-package+xml"]
        if len(roots)!=1:
            raise ParseError("prototype requires exactly one OPF rendition")
        opf = safe_name(roots[0])
        pkg = safe_xml(z.get(opf))
        # Strict policy: reject rights/encryption not proven to be font-only obfuscation.
        if "META-INF/rights.xml" in z.members:
            raise ParseError("EPUB rights/DRM metadata requires review")
        if "META-INF/encryption.xml" in z.members:
            enc = safe_xml(z.get("META-INF/encryption.xml"))
            protected = [n for n in enc.iter() if local(n.tag) == "encrypteddata"]
            if not protected:
                raise ParseError("EPUB contains unknown encryption metadata")
            for ed in protected:
                algo = [n.attrib.get("Algorithm","") for n in ed.iter() if local(n.tag)=="encryptionmethod"]
                uri = [n.attrib.get("URI","") for n in ed.iter() if local(n.tag)=="cipherreference"]
                target = href_target("", uri[0]) if len(uri)==1 else None
                if (len(algo)!=1 or algo[0] not in FONT_OBFUSCATION or not target
                    or target[1] or target[0] not in z.members
                    or not target[0].lower().endswith((".otf",".ttf",".woff",".woff2"))):
                    raise ParseError("EPUB contains protected or unknown encrypted content")
        metadata = next(iter(xml_children(pkg,"metadata")), None)
        vals = {}
        if metadata is not None:
            for n in metadata:
                if local(n.tag) in ("title","creator","language","identifier","rights","publisher","subject","date"):
                    val = xml_text(n)
                    if val:
                        vals.setdefault(local(n.tag), []).append(val)
        manifest_el = next(iter(xml_children(pkg,"manifest")), None)
        spine_el = next(iter(xml_children(pkg,"spine")), None)
        if manifest_el is None or spine_el is None:
            raise ParseError("manifest or spine missing")
        manifest = {}
        for n in xml_children(manifest_el,"item"):
            attr = n.attrib
            mid = attr.get("id","")
            if not mid or mid in manifest:
                raise ParseError("duplicate or absent manifest id")
            target = href_target(opf, attr.get("href",""))
            manifest[mid] = (target[0] if target else None, attr.get("media-type",""), attr.get("properties",""))
        spine = xml_children(spine_el,"itemref")
        if not spine:
            raise ParseError("empty spine")
        nav = []
        warnings = []
        v3nav = next((i for i in manifest.values() if "nav" in i[2].split()), None)
        ncx = manifest.get(spine_el.attrib.get("toc",""))
        try:
            if v3nav and v3nav[0]:
                nav = nav_epub3(z,v3nav[0])
            elif ncx and ncx[0]:
                nav = nav_epub2(z,ncx[0])
            else:
                warnings.append("navigation document missing; headings used")
        except ParseError as e:
            # Do not ingest decrypted or dangerous content; malformed navigation degrades.
            warnings.append(f"navigation unavailable: {e}")
        yield {"type":"document","format":"epub","version":pkg.attrib.get("version",""),
               "metadata":vals,"source_sha256":sha,"source_md5":md5,"spine_count":len(spine),
               "page_basis":"epub_spine","parser_version":PARSER_VERSION}
        for warning in warnings:
            yield {"type":"warning","message":warning}
        for item in nav:
            yield {"type":"navigation",**item}
        for idx,itemref in enumerate(spine,1):
            item = manifest.get(itemref.attrib.get("idref",""))
            if not item:
                raise ParseError("spine references unknown manifest item")
            filename,mime,properties = item
            if (not filename or mime not in ("application/xhtml+xml","text/html")):
                yield {"type":"warning","message":"unsupported/nonlocal spine resource","member":filename,"spine_index":idx}
                continue
            if "nav" in properties.split():
                yield {"type":"warning","message":"navigation spine document excluded as body text","member":filename,"spine_index":idx}
                continue
            linear=itemref.attrib.get("linear","yes")!="no"
            root=tree(z.get(filename))
            found = False
            for block in block_records(root,filename,idx,linear,nav,sha,(vals.get("language") or [""])[0]):
                found = True
                yield block
            if not found:
                yield {"type":"warning","message":"empty textual spine resource (image/cover or no visible text); visual/OCR review may be needed","member":filename,"spine_index":idx}
