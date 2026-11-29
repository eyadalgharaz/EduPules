"""Team 2 INPUT: AcademicProvider interface + dev fixture provider + real Team 1 provider."""
from .factory import make_academic_provider  # noqa: F401
from .interface import AcademicProvider, AcademicProviderError, StudentNotFound  # noqa: F401

CONTRACT = {"academic-feature-input": "1.0.0", "academic-calculation-contract": "1.0.0"}
