"""JSON-Schema validation of everything that crosses the Team 1 → Team 2 boundary."""
from __future__ import annotations

import json
import pathlib
from functools import lru_cache

import jsonschema

from .interface import AcademicProviderError

PKG = pathlib.Path(__file__).resolve().parent
CONTRACTS = PKG.parent.parent / "contracts"          # team-2-ai/INPUT/contracts (synced copies)
OWN_OUTPUT = PKG.parents[2] / "OUTPUT"               # team-2-ai/OUTPUT (canonical feature schema)


def _load(name: str) -> dict:
    for base in (CONTRACTS, OWN_OUTPUT):
        p = base / name
        if p.exists():
            return json.loads(p.read_text(encoding="utf-8"))
    raise FileNotFoundError(name)


@lru_cache(maxsize=1)
def feature_schema() -> dict:
    return _load("academic-feature-input-schema.json")


@lru_cache(maxsize=1)
def _validator() -> jsonschema.protocols.Validator:
    schema = feature_schema()
    cls = jsonschema.validators.validator_for(schema)
    return cls(schema, format_checker=cls.FORMAT_CHECKER)


def validate_feature_source(doc: dict) -> dict:
    errors = sorted(_validator().iter_errors(doc), key=lambda e: list(e.path))
    if errors:
        e = errors[0]
        where = "/".join(str(p) for p in e.path) or "<root>"
        raise AcademicProviderError(f"AcademicFeatureSource invalid at {where}: {e.message}",
                                    code="ai.academic_source_invalid", retryable=False)
    return doc


def validate_projection(doc: dict) -> dict:
    required = {"calculation_contract_version", "semester_gpa", "current_cgpa", "projected_cgpa", "credits", "courses"}
    missing = required - doc.keys()
    if missing:
        raise AcademicProviderError(f"Projection missing {sorted(missing)}", code="ai.academic_source_invalid", retryable=False)
    if not str(doc["calculation_contract_version"]).startswith("1."):
        raise AcademicProviderError("Unsupported academic-calculation-contract version "
                                    f"{doc['calculation_contract_version']} (expected 1.x)",
                                    code="ai.academic_contract_mismatch", retryable=False)
    return doc
