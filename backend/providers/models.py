"""Provider-independent product data models."""

from __future__ import annotations

from dataclasses import dataclass, field
from decimal import Decimal
from typing import Any, Mapping


@dataclass(frozen=True, slots=True)
class ProductSummary:
    """A provider-neutral search candidate."""

    provider: str
    provider_product_id: str
    manufacturer_part_number: str | None = None
    manufacturer: str | None = None
    description: str | None = None
    package: str | None = None
    product_url: str | None = None
    datasheet_url: str | None = None


@dataclass(frozen=True, slots=True)
class ProductDetail:
    """A provider-neutral product detail record."""

    provider: str
    provider_product_id: str
    manufacturer_part_number: str | None = None
    manufacturer: str | None = None
    description: str | None = None
    package: str | None = None
    product_url: str | None = None
    datasheet_url: str | None = None
    attributes: Mapping[str, Any] = field(default_factory=dict)


@dataclass(frozen=True, slots=True)
class PriceTier:
    minimum_quantity: int
    unit_price: Decimal


@dataclass(frozen=True, slots=True)
class ProductPriceStock:
    """Price and available inventory, cached separately from product details."""

    provider: str
    provider_product_id: str
    currency: str
    stock_quantity: int | None
    price_tiers: tuple[PriceTier, ...] = ()


@dataclass(frozen=True, slots=True)
class ProductSearchResults:
    query: str
    candidates: tuple[ProductSummary, ...]

    def exact_matches(self, manufacturer_part_number: str | None = None) -> tuple[ProductSummary, ...]:
        """Return every exact MPN match; never choose one when the result is ambiguous."""
        target = (manufacturer_part_number or self.query).strip().casefold()
        if not target:
            return ()
        return tuple(
            candidate
            for candidate in self.candidates
            if candidate.manufacturer_part_number is not None
            and candidate.manufacturer_part_number.strip().casefold() == target
        )

    @property
    def ambiguous(self) -> bool:
        return len(self.exact_matches()) > 1


@dataclass(frozen=True, slots=True)
class ProductAttachment:
    url: str
    name: str | None = None
    kind: str | None = None
    size_bytes: int | None = None
