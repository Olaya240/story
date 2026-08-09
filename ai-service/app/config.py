"""
config.py — Centralized application configuration.

Uses Pydantic Settings to load values from environment variables or a .env file.
All settings are typed and validated at startup.
"""

from functools import lru_cache
from typing import Optional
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

    # ── DB Pool ───────────────────────────────────────────────────────────────
    db_pool_size: int = 5
    db_max_overflow: int = 10

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


@lru_cache()
def get_settings() -> Settings:
    """
    Return a cached singleton of the Settings instance.
    Using lru_cache ensures the .env file is only parsed once.
    """
    return Settings()
