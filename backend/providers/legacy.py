"""Stable historical namespaces; these are data schema semantics, not registry defaults."""
import re

LEGACY_C_ID_PROVIDER = "lcsc"


def legacy_c_id(provider: str, product_id: str) -> str:
    """The c_id column is LCSC-only even if another registry uses a C-prefixed ID."""
    return product_id if provider == LEGACY_C_ID_PROVIDER and re.fullmatch(r"C[0-9]{1,31}", product_id) else ""
