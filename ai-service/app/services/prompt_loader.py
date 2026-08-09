"""
services/prompt_loader.py — External Prompt Template Loader.

Loads and caches external prompt text files from the app/prompts directory.
Separates prompt engineering from Python business logic.
"""

import os
from functools import lru_cache
from app.utils.logger import setup_logger

logger = setup_logger(__name__)

PROMPTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "prompts")


class PromptLoader:
    """
    Utility for loading and caching prompt templates from disk.
    """

    def __init__(self, prompts_directory: str = PROMPTS_DIR) -> None:
        self.prompts_directory = prompts_directory

    @lru_cache(maxsize=32)
    def load_template(self, filename: str) -> str:
        """
        Load prompt template string from disk. Uses LRU cache to prevent disk reads per request.
        """
        filepath = os.path.join(self.prompts_directory, filename)
        if not os.path.exists(filepath):
            logger.error(f"Prompt template file not found: {filepath}")
            raise FileNotFoundError(f"Prompt template '{filename}' not found at {filepath}")

        with open(filepath, "r", encoding="utf-8") as f:
            template = f.read()

        logger.debug(f"Loaded prompt template '{filename}' ({len(template)} chars)")
        return template

    def render(self, filename: str, **kwargs: str) -> str:
        """
        Load and format template with dynamic keyword arguments.
        """
        template = self.load_template(filename)
        return template.format(**kwargs)
