"""
Team1HttpAcademicProvider — the real provider (Team 1 academic-api-contract v1).

  GET  {base}/academic/feature-sources/{id}?as_of=
  POST {base}/academic/feature-sources:batchGet
  GET  {base}/academic/feature-sources?changed_since=
  POST {base}/academic/calculations/gpa-projection

Failures raise AcademicProviderError — callers return 503; there is NO fallback
to fixtures or to locally computed values.
"""
from __future__ import annotations

from datetime import datetime
from typing import Callable, Optional, Sequence

import httpx

from .interface import AcademicProviderError, StudentNotFound
from .validation import validate_feature_source, validate_projection


class Team1HttpAcademicProvider:
    name = "team1-http"

    def __init__(self, base_url: str, token_supplier: Callable[[], str], timeout: float = 5.0,
                 client: Optional[httpx.Client] = None):
        if not base_url:
            raise ValueError("ACADEMIC_API_BASE_URL is required for team1-http")
        self._base = base_url.rstrip("/")
        self._token = token_supplier
        self._client = client or httpx.Client(timeout=timeout)

    def _req(self, method: str, path: str, **kw) -> dict:
        try:
            r = self._client.request(method, self._base + path,
                                     headers={"Authorization": f"Bearer {self._token()}"}, **kw)
        except httpx.HTTPError as e:
            raise AcademicProviderError(f"Team 1 unreachable: {e}") from e
        if r.status_code == 404:
            raise StudentNotFound(path)
        if r.status_code in (501, 405):
            raise AcademicProviderError(f"Team 1 endpoint {method} {path} not implemented yet",
                                        code="ai.academic_source_not_implemented", retryable=False)
        if r.status_code >= 400:
            raise AcademicProviderError(f"Team 1 returned {r.status_code} for {method} {path}",
                                        retryable=r.status_code >= 500)
        return r.json()

    @staticmethod
    def _as_of(as_of: Optional[datetime]) -> dict:
        return {"as_of": as_of.isoformat()} if as_of else {}

    def get_feature_source(self, student_id: str, as_of: Optional[datetime] = None) -> dict:
        return validate_feature_source(self._req("GET", f"/academic/feature-sources/{student_id}", params=self._as_of(as_of)))

    def batch_get_feature_sources(self, student_ids: Sequence[str], as_of: Optional[datetime] = None) -> dict:
        body = {"student_ids": list(student_ids), **self._as_of(as_of)}
        out = self._req("POST", "/academic/feature-sources:batchGet", json=body)
        for d in out.get("items", []):
            validate_feature_source(d)
        return {"items": out.get("items", []), "missing": out.get("missing", [])}

    def list_changed_students(self, changed_since: datetime) -> list[str]:
        ids: list[str] = []
        page = 1
        while True:
            out = self._req("GET", "/academic/feature-sources", params={"changed_since": changed_since.isoformat(), "page": page})
            items = out.get("items", out if isinstance(out, list) else [])
            ids += [i["student"]["id"] if isinstance(i, dict) else i for i in items]
            if not items or len(ids) >= out.get("total", len(ids)):
                return ids
            page += 1

    def project_gpa(self, student_id: str, hypothetical: Sequence[dict], target_cgpa: Optional[float] = None) -> dict:
        body = {"student_id": student_id, "hypothetical": list(hypothetical)}
        if target_cgpa is not None:
            body["target_cgpa"] = target_cgpa
        return validate_projection(self._req("POST", "/academic/calculations/gpa-projection", json=body))
