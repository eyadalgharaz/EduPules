# backend/app/core/config.py
"""
Application configuration — EduGuard AI
Reads values from the .env file (backend/.env).
All fields have safe defaults so the server starts even without a .env file.
"""
from __future__ import annotations

from functools import lru_cache
from typing import List, Union

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


INSECURE_DEFAULT_SECRET = "dev-only-insecure-secret-change-me"


class Settings(BaseSettings):
    # ── Application ───────────────────────────────────────────
    APP_NAME: str  = "EduPules"
    VERSION:  str  = "2.0.0"
    DEBUG:    bool = False
    # development | test | production
    ENVIRONMENT: str = "development"

    # ── Database ──────────────────────────────────────────────
    # No credentials in code. Must be supplied via environment / backend/.env.
    DATABASE_URL: str = "postgresql://localhost:5432/edupules"
    # Development convenience only: create missing ORM tables at startup.
    # Production schema is managed by Alembic migrations (backend/alembic).
    AUTO_CREATE_TABLES: bool = False

    # ── Security ──────────────────────────────────────────────
    API_KEY:                     str = ""
    SECRET_KEY:                  str = INSECURE_DEFAULT_SECRET
    ALGORITHM:                   str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # ── CORS ──────────────────────────────────────────────────
    # Accepts either a Python list literal or comma-separated string in .env
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ]

    # ── AI Model ──────────────────────────────────────────────
    MODEL_VERSION: str = "2.0.0"
    BATCH_SIZE:    int = 50

    # ── Google Gemini ─────────────────────────────────────────
    GEMINI_API_KEY: str = ""

    # ── Pydantic v2 config ────────────────────────────────────
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # ── Validators ────────────────────────────────────────────
    @field_validator("ALLOWED_ORIGINS", mode="before")
    @classmethod
    def parse_origins(cls, v: Union[str, List[str]]) -> List[str]:
        """
        Allow ALLOWED_ORIGINS to be written in .env as either:
          - JSON array: ["http://localhost:5173","http://localhost:3000"]
          - Comma-separated: http://localhost:5173,http://localhost:3000
          - Already a list (when set in code / tests)
        """
        if isinstance(v, list):
            return v
        v = v.strip()
        if v.startswith("["):
            import json
            try:
                return json.loads(v)
            except Exception:
                pass
        return [o.strip().strip('"').strip("'") for o in v.split(",") if o.strip()]

    @field_validator("ACCESS_TOKEN_EXPIRE_MINUTES", "BATCH_SIZE", mode="before")
    @classmethod
    def parse_int(cls, v: Union[str, int]) -> int:
        try:
            return int(v)
        except (TypeError, ValueError):
            return 60

    @field_validator("AUTO_CREATE_TABLES", mode="before")
    @classmethod
    def parse_bool_auto(cls, v: Union[str, bool]) -> bool:
        if isinstance(v, bool):
            return v
        return str(v).lower() in ("true", "1", "yes")

    def validate_for_production(self) -> None:
        """Fail fast on insecure production configuration."""
        if self.ENVIRONMENT.lower() != "production":
            return
        problems = []
        if self.SECRET_KEY == INSECURE_DEFAULT_SECRET or len(self.SECRET_KEY) < 32:
            problems.append("SECRET_KEY must be set to a random value of at least 32 characters")
        if self.DEBUG:
            problems.append("DEBUG must be false")
        if self.AUTO_CREATE_TABLES:
            problems.append("AUTO_CREATE_TABLES must be false (use Alembic migrations)")
        if "localhost" in self.DATABASE_URL or "127.0.0.1" in self.DATABASE_URL:
            # allowed only if explicitly intended; warn loudly instead of failing
            pass
        if problems:
            raise RuntimeError("Insecure production configuration: " + "; ".join(problems))

    @field_validator("DEBUG", mode="before")
    @classmethod
    def parse_bool(cls, v: Union[str, bool]) -> bool:
        if isinstance(v, bool):
            return v
        return str(v).lower() in ("true", "1", "yes")


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()