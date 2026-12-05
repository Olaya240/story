"""
config.py — Centralized application configuration.

Uses Pydantic Settings to load values from environment variables or a .env file.
All settings are typed and validated at startup.
"""

from functools import lru_cache
from typing import Optional
from pydantic import field_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """
    Application-wide settings.
    Values are loaded from environment variables or the .env file.
    """

    # ── App ───────────────────────────────────────────────────────────────────
    app_name: str = "Story Connect AI"
    app_version: str = "1.0.0"
    debug: bool = False

    # ── Ollama ────────────────────────────────────────────────────────────────
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "mistral"
    ollama_timeout: int = 300  # seconds (Mistral cold-start can be slow)

    # ── Server ────────────────────────────────────────────────────────────────
    host: str = "0.0.0.0"
    port: int = 8080

    # ── PostgreSQL ────────────────────────────────────────────────────────────
    # Format: postgresql://user:password@host:5432/dbname
    # The service auto-converts to postgresql+asyncpg:// for async support.
    # Leave unset to run in AI-only mode (no DB context enrichment).
    database_url: Optional[str] = None

    # ── JWT Security (Shared with Node.js backend) ────────────────────────────
    jwt_secret: str
    jwt_algorithm: str = "HS256"

    @field_validator("jwt_secret")
    @classmethod
    def require_strong_jwt_secret(cls, value: str) -> str:
        if len(value) < 32 or value == "story-connect-local-development-secret":
            raise ValueError("JWT_SECRET must be explicitly configured with at least 32 characters")
        return value

    # ── CORS Settings ─────────────────────────────────────────────────────────
    # Production should configure AI_ALLOWED_ORIGINS via environment variables
    # e.g.: AI_ALLOWED_ORIGINS=https://app.hotels-story.com,https://api.hotels-story.com
    ai_allowed_origins: str = "http://localhost:5173,http://localhost:4000,http://localhost:3000"

    @property
    def cors_origins(self) -> list[str]:
        """Parse comma-separated origins list."""
        return [origin.strip() for origin in self.ai_allowed_origins.split(",") if origin.strip()]

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8", "extra": "ignore"}


@lru_cache()
def get_settings() -> Settings:
    """
    Return a cached singleton of the Settings instance.
    Using lru_cache ensures the .env file is only parsed once.
    """
    return Settings()
