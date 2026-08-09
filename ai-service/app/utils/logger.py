"""
utils/logger.py — Centralized logging configuration.

Provides a factory function to create consistently formatted loggers
across all modules. Log level is controlled by the DEBUG setting.
"""

import logging
import sys

from app.config import get_settings

settings = get_settings()

# ── Log Format ────────────────────────────────────────────────────────────────
LOG_FORMAT = "[%(asctime)s] [%(levelname)-8s] [%(name)s] %(message)s"
DATE_FORMAT = "%Y-%m-%d %H:%M:%S"


def setup_logger(name: str) -> logging.Logger:
    """
    Create and return a named logger with a consistent format.

    Uses stdout as the output stream for container-friendly logging.
    Avoids duplicate handlers if the logger was already set up.

    Args:
        name: Logger name — typically __name__ of the calling module.

    Returns:
        A configured logging.Logger instance.
    """
    logger = logging.getLogger(name)

    # Guard against adding duplicate handlers on reimport
    if not logger.handlers:
        handler = logging.StreamHandler(sys.stdout)
        formatter = logging.Formatter(LOG_FORMAT, datefmt=DATE_FORMAT)
        handler.setFormatter(formatter)
        logger.addHandler(handler)

    # DEBUG mode gives verbose output; production uses INFO
    logger.setLevel(logging.DEBUG if settings.debug else logging.INFO)
    logger.propagate = False  # Prevent double logging via root logger

    return logger
