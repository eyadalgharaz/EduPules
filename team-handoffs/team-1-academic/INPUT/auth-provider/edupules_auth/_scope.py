from __future__ import annotations

from typing import Optional

from .permissions import has_permission
from .principal import Principal


def check(principal: Principal, permission: str, scope: Optional[dict]) -> bool:
    if not principal.is_active or not has_permission(principal.permissions, permission):
        return False
    if not scope:
        return True
    s = principal.scopes or {}
    if s.get("all"):
        return True
    if "department_id" in scope and scope["department_id"] in s.get("department_ids", []):
        return True
    if "faculty_id" in scope and scope["faculty_id"] in s.get("faculty_ids", []):
        return True
    # No organisational scope matched → only object-scope rules (evaluated by the owning module) may grant.
    return not ({"department_id", "faculty_id"} & scope.keys())
