"""
edupules_academic — Team 1 Academic Management module (skeleton).

Status: SKELETON. `calculation` and `feature_source` are implemented and
unit-tested; the HTTP router returns 501 for every endpoint that Team 1 has
not implemented yet (never fake data). See ../README.md.
"""
from .calculation import CALCULATION_CONTRACT_VERSION  # noqa: F401

MODULE_NAME = "academic"
API_PREFIXES = ("/students", "/courses", "/sections", "/enrollments", "/attendance", "/assessments",
                "/materials", "/document-requests", "/departments", "/faculties", "/programs",
                "/academic-years", "/semesters", "/academic", "/me")
