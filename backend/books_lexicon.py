"""Optional, offline word-only lexicon. No remote loading or user query paths."""
from __future__ import annotations

from dataclasses import dataclass
import hashlib
import io
import os
from pathlib import Path
import stat
import unicodedata

KIND = "word-dict-v1"
MAX_DICTIONARY_BYTES = 4 * 1024 * 1024
MAX_WORDS = 150_000
MAX_WORD_LENGTH = 32


class LexiconError(ValueError):
    """Malformed/unavailable dictionary, never a reason to fall back silently."""


@dataclass(frozen=True, slots=True)
class WordLexicon:
    sha256: str
    words: frozenset[str]
    max_length: int

    @property
    def contract_tag(self):
        # Binding normalization version matters because NFKC/casefold may change.
        return ["sqlite-fts5-cjk-word-dict-v1", self.sha256, unicodedata.unidata_version]

    def segment(self, run):
        i = 0
        while i < len(run):
            for n in range(min(self.max_length, len(run) - i), 1, -1):
                word = run[i:i+n]
                if word in self.words:
                    break
            else:
                word = run[i]
            yield word
            i += len(word)

    def tokens(self, text, cjk):
        """Same alnum/NFKC policy as v1; CJK uses words plus unmatched singles.

        No unit/model normalization, stemming, or aliases are implied.
        """
        text = unicodedata.normalize("NFKC", text).casefold()
        i = 0
        while i < len(text):
            if cjk(text[i]):
                start = i
                while i < len(text) and cjk(text[i]):
                    i += 1
                for word in self.segment(text[start:i]):
                    if len(word) == 1:
                        yield f"zhu{ord(word):x}"
                    else:
                        yield "zww" + "x".join(f"{ord(ch):x}" for ch in word)
            elif text[i].isalnum():
                start = i
                while i < len(text) and text[i].isalnum() and not cjk(text[i]):
                    i += 1
                if i - start <= 128:
                    yield "w" + text[start:i]
            else:
                i += 1


def _identity(st):
    return st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns, st.st_ctime_ns


def _read_secure(path):
    """Open a bounded regular file via POSIX no-follow directory descriptors."""
    if (path.anchor != "/" or ".." in path.parts or not path.name
            or os.open not in os.supports_dir_fd or not hasattr(os, "O_DIRECTORY")
            or not hasattr(os, "O_NOFOLLOW") or not hasattr(os, "O_NONBLOCK")):
        raise LexiconError("dictionary requires an absolute, ordinary POSIX no-follow path")
    fd = os.open("/", os.O_RDONLY | os.O_DIRECTORY)
    try:
        for component in path.parts[1:-1]:
            child = os.open(component, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
            os.close(fd)
            fd = child
        file_fd = os.open(path.name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
        try:
            before = os.fstat(file_fd)
            if not stat.S_ISREG(before.st_mode) or before.st_size > MAX_DICTIONARY_BYTES:
                raise LexiconError("dictionary must be a bounded ordinary file")
            with os.fdopen(file_fd, "rb", closefd=False) as stream:
                data = stream.read(MAX_DICTIONARY_BYTES + 1)
            after = os.fstat(file_fd)
            current = os.stat(path.name, dir_fd=fd, follow_symlinks=False)
            if (len(data) > MAX_DICTIONARY_BYTES or len(data) != before.st_size
                    or _identity(before) != _identity(after) or _identity(after) != _identity(current)):
                raise LexiconError("dictionary changed during reading")
            return data
        finally:
            os.close(file_fd)
    finally:
        os.close(fd)


def load_word_lexicon(path, expected_sha256, cjk):
    """Strict content-hash + UTF-8 validation of an operator-supplied word list.

    Each nonempty line is a CJK-only 2–32-character normalized word.  No Jieba
    frequency/POS columns, arbitrary comments, remote paths or runtime mutation.
    """
    try:
        data = _read_secure(Path(path))
    except (OSError, UnicodeError) as exc:
        raise LexiconError("dictionary missing, unreadable or unsafe") from exc
    actual = hashlib.sha256(data).hexdigest()
    if actual != expected_sha256:
        raise LexiconError("dictionary SHA256 mismatch; supply the expected file or use a new index")
    try:
        decoded = data.decode("utf-8")
    except UnicodeError as exc:
        raise LexiconError("dictionary must be valid UTF-8") from exc
    words = set()
    # Split LF explicitly (CRLF accepted); do not allow arbitrary control separators.
    for line in io.StringIO(decoded):
        if line.endswith("\n"):
            line = line[:-1]
        if line.endswith("\r"):
            line = line[:-1]
        if not line:
            continue
        word = unicodedata.normalize("NFKC", line).casefold()
        if not 2 <= len(word) <= MAX_WORD_LENGTH or not all(cjk(ch) for ch in word):
            raise LexiconError("dictionary line must be a single 2–32 character CJK word")
        if word in words:
            raise LexiconError("dictionary has duplicate normalized words")
        words.add(word)
        if len(words) > MAX_WORDS:
            raise LexiconError("dictionary entry budget exceeded")
    if not words:
        raise LexiconError("dictionary contains no valid words")
    return WordLexicon(actual, frozenset(words), max(map(len, words)))
