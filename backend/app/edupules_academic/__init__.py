"""
edupules_academic — Team 1 Academic Management module (production-ready foundation)

This package is designed to be dropped into the EduPules monorepo without
breaking existing Team 2 / Team 3 code.

Public surface:
  - calculation          (pure GPA / standing / attendance engine)
  - feature_source       (shapes AcademicFeatureSource for Team 2)
  - interfaces           (AcademicReadService, AcademicScopeResolver protocols)
  - models               (SQLAlchemy models for schema "academic")
  - router               (FastAPI router implementing academic-api-contract.yaml)
  - store / repository   (data access)
  - services             (business logic)

Integration:
  See docs/INTEGRATION.md
"""
from .calculation import CALCULATION_CONTRACT_VERSION

MODULE_NAME = "academic"
API_PREFIXES = (
    "/students", "/courses", "/sections", "/enrollments", "/attendance",
    "/assessments", "/materials", "/document-requests", "/departments",
    "/faculties", "/programs", "/academic-years", "/semesters", "/academic", "/me",
)

__all__ = [
    "CALCULATION_CONTRACT_VERSION",
    "MODULE_NAME",
    "API_PREFIXES",
    "build_router",
]
