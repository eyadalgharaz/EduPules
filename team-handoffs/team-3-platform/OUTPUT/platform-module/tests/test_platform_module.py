import json
import pathlib

import pytest

from edupules_events import EventInvalid
from edupules_platform.events import InMemoryEventPublisher, new_envelope
from edupules_platform.notifications import plan_notifications
from edupules_platform.rbac import effective_permissions, load_catalogue, seed_default_roles, validate_role_bundle

EX = pathlib.Path(__file__).resolve().parents[3] / "INPUT/notification-events/examples"
U = "00000000-0000-4000-8000-{:012d}".format


class Resolver:
    def user_for_student(self, sid):
        return {U(101): U(18), U(102): U(31)}.get(sid)

    def section_instructors(self, sec):
        return [U(15)]

    def department_heads(self, dep):
        return [U(14)]


def ex(n):
    return json.loads((EX / n).read_text(encoding="utf-8"))


def test_publisher_validates():
    pub = InMemoryEventPublisher()
    pub.publish(new_envelope("academic.enrollment.changed", "team-1-academic", "student", U(101),
                             {"student_id": U(101), "section_id": U(601), "change": "registered"}))
    assert len(pub.events) == 1
    with pytest.raises(EventInvalid):
        pub.publish(new_envelope("academic.enrollment.changed", "team-2-ai", "student", U(101),
                                 {"student_id": U(101), "section_id": U(601), "change": "registered"}))


def test_critical_alert_goes_to_advisor_and_head_not_student_by_default():
    n = plan_notifications(ex("event-ai-risk-alert-raised.json"), Resolver(), {})
    assert {x.user_id for x in n} == {U(17), U(14)}
    n2 = plan_notifications(ex("event-ai-risk-alert-raised.json"), Resolver(), {"notifications.notify_student_on_risk": True})
    assert U(31) in {x.user_id for x in n2}


def test_attendance_warning_student_and_instructor():
    n = plan_notifications(ex("event-academic-attendance-threshold.json"), Resolver(), {})
    assert {x.user_id for x in n} == {U(31), U(15)}


def test_rbac_from_contract():
    cat = load_catalogue()
    assert validate_role_bundle(["academic.grades.read", "made.up.key"], cat) == ["made.up.key"]
    assert "academic.grades.publish" in effective_permissions([["*"]], cat)
    roles = seed_default_roles(cat)
    assert {r["key"] for r in roles} >= {"student", "professor", "dean"}
