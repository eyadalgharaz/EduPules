"""
In-memory store + thin SQLAlchemy repository layer.

Why two backends?
- MemoryStore: safe for local demo, unit tests, and CI without a real Postgres.
- SqlStore: production path using the academic schema models.

Both expose the same interface so the router/services stay backend-agnostic.
Switch with ACADEMIC_STORE=memory|sql (default: memory for safety).
"""
from __future__ import annotations

import copy
import uuid
from datetime import date, datetime, timezone
from typing import Any, Optional
from uuid import UUID


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _new_id() -> str:
    return str(uuid.uuid4())


def _iso(dt: datetime | date | None) -> str | None:
    if dt is None:
        return None
    if isinstance(dt, date) and not isinstance(dt, datetime):
        return dt.isoformat()
    return dt.isoformat()


class MemoryStore:
    """Thread-unsafe simple store — perfect for single-process dev and tests."""

    def __init__(self) -> None:
        self.faculties: dict[str, dict] = {}
        self.departments: dict[str, dict] = {}
        self.programs: dict[str, dict] = {}
        self.academic_years: dict[str, dict] = {}
        self.semesters: dict[str, dict] = {}
        self.regulations: dict[str, dict] = {}
        self.students: dict[str, dict] = {}
        self.courses: dict[str, dict] = {}
        self.prerequisites: list[dict] = []
        self.sections: dict[str, dict] = {}
        self.enrollments: dict[str, dict] = {}
        self.grade_components: dict[str, dict] = {}
        self.component_scores: dict[str, dict] = {}
        self.grade_records: dict[str, dict] = {}
        self.attendance_sessions: dict[str, dict] = {}
        self.attendance_records: dict[str, dict] = {}
        self.assessments: dict[str, dict] = {}
        self.submissions: dict[str, dict] = {}
        self.materials: dict[str, dict] = {}
        self.document_requests: dict[str, dict] = {}
        self._seed_demo()

    # ── seed minimal demo data so the API is immediately usable ────────────
    def _seed_demo(self) -> None:
        reg_id = "00000000-0000-4000-8000-00000000f001"
        self.regulations[reg_id] = {
            "id": reg_id,
            "code": "TEMPLATE-4PT-CREDIT-HOURS",
            "name": "TEMPLATE — 4.0 scale credit-hour regulation",
            "version": 1,
            "status": "active",
            "effective_from": "2026-09-01",
            "document": None,  # filled from template on first GET
            "created_at": _iso(_now()),
            "updated_at": _iso(_now()),
        }

        fac_id = _new_id()
        self.faculties[fac_id] = {
            "id": fac_id, "code": "ENG", "name": "Faculty of Engineering",
            "dean_user_id": None, "created_at": _iso(_now()), "updated_at": _iso(_now()),
        }
        dep_id = _new_id()
        self.departments[dep_id] = {
            "id": dep_id, "faculty_id": fac_id, "code": "CSE",
            "name": "Computer Science & Engineering", "head_user_id": None,
            "created_at": _iso(_now()), "updated_at": _iso(_now()),
        }
        prog_id = _new_id()
        self.programs[prog_id] = {
            "id": prog_id, "department_id": dep_id, "code": "BSC-CSE",
            "name": "B.Sc. Computer Science", "degree": "bachelor",
            "regulation_id": reg_id, "required_credits": 132, "duration_years": 4,
            "status": "active", "created_at": _iso(_now()), "updated_at": _iso(_now()),
        }
        year_id = _new_id()
        self.academic_years[year_id] = {
            "id": year_id, "code": "2026-2027",
            "starts_on": "2026-09-01", "ends_on": "2027-06-30",
        }
        sem_id = _new_id()
        self.semesters[sem_id] = {
            "id": sem_id, "academic_year_id": year_id, "code": "2026-FALL",
            "term": "fall", "starts_on": "2026-09-15", "ends_on": "2026-12-31",
            "registration_opens": "2026-08-01T00:00:00Z",
            "registration_closes": "2026-09-20T23:59:59Z",
            "status": "active",
        }

    # ── generic helpers ────────────────────────────────────────────────────
    def list_(self, collection: dict[str, dict], **filters) -> list[dict]:
        items = list(collection.values())
        for k, v in filters.items():
            if v is None:
                continue
            items = [i for i in items if i.get(k) == v]
        return copy.deepcopy(items)

    def get(self, collection: dict[str, dict], id_: str) -> dict | None:
        item = collection.get(id_)
        return copy.deepcopy(item) if item else None

    def create(self, collection: dict[str, dict], data: dict, id_key: str = "id") -> dict:
        item = copy.deepcopy(data)
        item.setdefault(id_key, _new_id())
        item.setdefault("created_at", _iso(_now()))
        item.setdefault("updated_at", _iso(_now()))
        collection[item[id_key]] = item
        return copy.deepcopy(item)

    def update(self, collection: dict[str, dict], id_: str, patch: dict) -> dict | None:
        if id_ not in collection:
            return None
        collection[id_].update(patch)
        collection[id_]["updated_at"] = _iso(_now())
        return copy.deepcopy(collection[id_])

    def delete(self, collection: dict[str, dict], id_: str) -> bool:
        return collection.pop(id_, None) is not None


# Singleton used by the default memory backend
_default_store: MemoryStore | None = None


def get_memory_store() -> MemoryStore:
    global _default_store
    if _default_store is None:
        _default_store = MemoryStore()
    return _default_store


def reset_memory_store() -> MemoryStore:
    """Useful in tests."""
    global _default_store
    _default_store = MemoryStore()
    return _default_store
