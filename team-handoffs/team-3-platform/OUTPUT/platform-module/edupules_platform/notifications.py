"""
Event → notification mapping (notification-event-contract.json x-contract.subscribed_event_types).

Recipient resolution that needs academic relationships (section instructors,
department head of a student) is asked through RecipientResolver — Team 3 does
not read academic tables. Team 2 already resolves advisor_user_ids into the
alert event.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Optional, Protocol


class RecipientResolver(Protocol):
    def user_for_student(self, student_id: str) -> Optional[str]: ...
    def section_instructors(self, section_id: str) -> list[str]: ...
    def department_heads(self, department_id: str) -> list[str]: ...


@dataclass(frozen=True)
class PlannedNotification:
    user_id: str
    template: str
    category: str
    priority: str
    title: str
    message: str
    link: Optional[str]
    source_event_id: str


def plan_notifications(envelope: dict, resolver: RecipientResolver, settings: dict) -> list[PlannedNotification]:
    t, d, eid = envelope["event_type"], envelope["data"], envelope["event_id"]
    out: list[PlannedNotification] = []

    def add(users, template, category, priority, title, message, link=None):
        for u in dict.fromkeys(u for u in users if u):
            out.append(PlannedNotification(u, template, category, priority, title, message, link, eid))

    if t == "ai.risk.alert_raised":
        users = list(d.get("advisor_user_ids", []))
        if d["severity"] == "critical" and d.get("department_id"):
            users += resolver.department_heads(d["department_id"])
        add(users, "risk_alert", "ai.risk_alert", "high" if d["severity"] == "critical" else "medium",
            d["title"], f"{d.get('student_label', 'A student')}: {d['summary']} — {d['recommended_action']}", d.get("link"))
        if settings.get("notifications.notify_student_on_risk") is True:
            add([resolver.user_for_student(d["student_id"])], "risk_alert_student", "ai.risk_alert", "medium",
                "Your advisor may reach out", "Your academic advisor has been asked to check in with you.")
    elif t == "ai.intervention.created":
        add([d.get("assigned_to_user_id"), resolver.user_for_student(d["student_id"])], "intervention_assigned",
            "ai.intervention", d.get("priority", "medium"), "New support plan", d["title"])
    elif t == "ai.intervention.completed":
        add([resolver.user_for_student(d["student_id"]), d.get("created_by_user_id")], "intervention_completed",
            "ai.intervention", "low", "Support plan completed", d["title"])
    elif t == "academic.grade.published":
        add([resolver.user_for_student(d["student_id"])], "grade_published", "academic.grade", "medium",
            "Grade published", f"A {'final ' if d.get('is_final') else ''}grade for {d['course_code']} is available.")
    elif t == "academic.attendance.threshold_crossed":
        msg = f"Absence in {d['course_code']} reached {d['absence_pct']:.0f}% ({d['status'].replace('_', ' ')})."
        add([resolver.user_for_student(d["student_id"])], "attendance_warning", "academic.attendance", "high",
            "Attendance warning", msg)
        add(resolver.section_instructors(d["section_id"]), "attendance_warning_staff", "academic.attendance", "medium",
            "Attendance warning", f"{d.get('student_label', 'A student')}: {msg}")
    return out
