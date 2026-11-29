"""
Validates every contract in team-handoffs/:

  * JSON files parse; JSON Schemas are valid Draft 2020-12 schemas
  * OpenAPI files are valid OpenAPI 3.1 (openapi-spec-validator)
  * every operation has x-status (implemented|planned) and an operationId
  * example payloads validate against their schemas
  * contract-registry.json entries are complete and point at existing files
  * x-contract versions in the registry match the files

    pip install jsonschema pyyaml openapi-spec-validator
    python team-handoffs/tools/validate_contracts.py
"""
from __future__ import annotations

import json
import pathlib
import sys

import jsonschema
import yaml

ROOT = pathlib.Path(__file__).resolve().parents[1]
errors: list[str] = []


def err(msg: str) -> None:
    errors.append(msg)


def check_json_schemas() -> int:
    n = 0
    for p in sorted(ROOT.rglob("*.json")):
        if "INPUT/contracts" in p.as_posix():
            continue
        try:
            d = json.loads(p.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:
            err(f"{p.relative_to(ROOT)}: invalid JSON: {e}")
            continue
        if isinstance(d, dict) and "$schema" in d:
            try:
                jsonschema.Draft202012Validator.check_schema(d)
                n += 1
            except jsonschema.SchemaError as e:
                err(f"{p.relative_to(ROOT)}: invalid JSON Schema: {e.message}")
            for i, ex in enumerate(d.get("examples", [])):
                try:
                    jsonschema.Draft202012Validator(d, format_checker=jsonschema.Draft202012Validator.FORMAT_CHECKER).validate(ex)
                except jsonschema.ValidationError as e:
                    err(f"{p.relative_to(ROOT)}: examples[{i}] invalid: {e.message}")
    return n


def check_openapi() -> int:
    from openapi_spec_validator import validate
    n = 0
    for p in sorted(ROOT.rglob("*.yaml")):
        if "INPUT/contracts" in p.as_posix():
            continue
        spec = yaml.safe_load(p.read_text(encoding="utf-8"))
        if not isinstance(spec, dict) or "openapi" not in spec:
            continue
        try:
            validate(spec)
        except Exception as e:  # noqa: BLE001
            err(f"{p.relative_to(ROOT)}: invalid OpenAPI: {str(e).splitlines()[0]}")
        for path, item in spec.get("paths", {}).items():
            for m, op in item.items():
                if m not in ("get", "post", "put", "patch", "delete"):
                    continue
                if op.get("x-status") not in ("implemented", "planned"):
                    err(f"{p.name} {m.upper()} {path}: missing x-status")
                if not op.get("operationId"):
                    err(f"{p.name} {m.upper()} {path}: missing operationId")
        n += 1
    return n


def check_examples() -> int:
    """Feature-source examples vs schema; event examples vs registry."""
    n = 0
    fs = json.loads((ROOT / "team-2-ai/OUTPUT/academic-feature-input-schema.json").read_text(encoding="utf-8"))
    v = jsonschema.Draft202012Validator(fs, format_checker=jsonschema.Draft202012Validator.FORMAT_CHECKER)
    ex = ROOT / "team-2-ai/INPUT/academic-provider/examples"
    for doc in [json.loads((ex / "feature-source-response.json").read_text(encoding="utf-8"))] + \
            json.loads((ex / "feature-sources-batch-response.json").read_text(encoding="utf-8"))["items"]:
        for e in v.iter_errors(doc):
            err(f"feature-source example invalid: {e.message}")
        n += 1
    sys.path.insert(0, str(ROOT / "team-3-platform/INPUT/notification-events"))
    from edupules_events import validate_event
    for p in sorted((ROOT / "team-3-platform/INPUT/notification-events/examples").glob("event-*.json")):
        try:
            validate_event(json.loads(p.read_text(encoding="utf-8")))
            n += 1
        except Exception as e:  # noqa: BLE001
            err(f"{p.name}: {e}")
    return n


def _resolve(ref: str):
    file, _, pointer = ref.partition("#")
    p = ROOT / file
    if not p.exists():
        return None
    if not pointer:
        return True
    d = json.loads(p.read_text(encoding="utf-8"))
    for part in pointer.strip("/").split("/"):
        d = d[int(part)] if isinstance(d, list) else d.get(part) if isinstance(d, dict) else None
        if d is None:
            return None
    return True


def check_registry() -> int:
    reg = json.loads((ROOT / "integration/contract-registry.json").read_text(encoding="utf-8"))
    need = ["contract", "version", "owner", "consumers", "canonical", "input_format", "output_format", "example_payload",
            "validation_rules", "error_behavior", "replacement_instructions"]
    for h in reg["handoffs"]:
        for k in need:
            if not h.get(k):
                err(f"registry {h.get('id')}: missing {k}")
        if not (ROOT / h["canonical"]).exists():
            err(f"registry {h['id']}: canonical {h['canonical']} not found")
            continue
        if _resolve(h["example_payload"]) is None:
            err(f"registry {h['id']}: example {h['example_payload']} not found")
        c = ROOT / h["canonical"]
        if c.suffix == ".json":
            ver = json.loads(c.read_text(encoding="utf-8")).get("x-contract", {}).get("version")
        else:
            ver = yaml.safe_load(c.read_text(encoding="utf-8"))["info"]["version"]
        if ver != h["version"]:
            err(f"registry {h['id']}: version {h['version']} != file {ver}")
    return len(reg["handoffs"])


def main() -> int:
    counts = {"json_schemas": check_json_schemas(), "openapi": check_openapi(),
              "examples": check_examples(), "registry_handoffs": check_registry()}
    if errors:
        print("FAILED:\n  " + "\n  ".join(errors))
        return 1
    print("OK —", ", ".join(f"{k}={v}" for k, v in counts.items()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
