"""
services/ollama_service.py — Low-level Ollama API client.

This service is the ONLY layer that communicates with Ollama.
The frontend never talks to Ollama directly — all AI calls go through here.

Responsibilities:
  - Send prompts to the Ollama /api/generate endpoint
  - Handle HTTP errors, timeouts, and connection failures
  - Provide a health-check for the Ollama server
"""

import json
import requests
from typing import Generator, Optional

from app.config import get_settings
from app.utils.logger import setup_logger

logger = setup_logger(__name__)
settings = get_settings()


class OllamaService:
    """
    HTTP client for the Ollama inference server.

    All communication with Ollama is encapsulated here, making it easy
    to swap out the AI backend in the future (e.g., OpenAI, Groq).
    """

    def __init__(self) -> None:
        self.base_url: str = settings.ollama_base_url
        self.model: str = settings.ollama_model
        self.timeout: int = settings.ollama_timeout

    # ── Public Methods ────────────────────────────────────────────────────────

    def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> str:
        """
        Send a prompt to Ollama and return the model's text response.

        Args:
            prompt:        The user-facing question or instruction.
            system_prompt: Optional system message to give the model context/persona.

        Returns:
            The generated text response from the model (stripped of whitespace).

        Raises:
            ConnectionError: If the Ollama server is unreachable.
            TimeoutError:    If the model does not respond within the timeout.
            RuntimeError:    For any other HTTP or unexpected error.
        """
        url = f"{self.base_url}/api/generate"

        payload: dict = {
            "model": self.model,
            "prompt": prompt,
            "stream": False,  # We receive the full response at once
        }

        if system_prompt:
            payload["system"] = system_prompt
        if temperature is not None or max_tokens is not None:
            options: dict = {}
            if temperature is not None:
                options["temperature"] = temperature
            if max_tokens is not None:
                options["num_predict"] = max_tokens
            payload["options"] = options

        logger.info(f"-> Ollama [{self.model}] | {url}")
        logger.debug(f"Prompt preview: {prompt[:120].replace(chr(10), ' ')}...")

        try:
            response = requests.post(
                url,
                json=payload,
                timeout=self.timeout,
            )
            response.raise_for_status()

            data: dict = response.json()
            answer: str = data.get("response", "").strip()

            logger.info(f"<- Ollama responded ({len(answer)} chars)")
            return answer

        except requests.exceptions.ConnectionError:
            msg = (
                f"Cannot connect to Ollama at {self.base_url}. "
                "Please ensure Ollama is running: `ollama serve`"
            )
            logger.error(msg)
            raise ConnectionError(msg)

        except requests.exceptions.Timeout:
            msg = f"Ollama request timed out after {self.timeout}s."
            logger.error(msg)
            raise TimeoutError(msg)

        except requests.exceptions.HTTPError as exc:
            msg = f"Ollama HTTP error: {exc.response.status_code} — {exc.response.text}"
            logger.error(msg)
            raise RuntimeError(msg)

        except Exception as exc:
            msg = f"Unexpected error communicating with Ollama: {exc}"
            logger.exception(msg)
            raise RuntimeError(msg)

    def generate_stream(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
    ) -> Generator[str, None, None]:
        """
        Send a prompt to Ollama and yield response tokens one by one as they arrive.

        Uses Ollama's streaming NDJSON format (`"stream": true`).
        Each yielded value is a partial text token string.

        Args:
            prompt:        The user-facing question or instruction.
            system_prompt: Optional system message to set the model context/persona.

        Yields:
            Token strings from the model response, one at a time.

        Raises:
            ConnectionError: If the Ollama server is unreachable.
            TimeoutError:    If the model does not respond within the timeout.
            RuntimeError:    For any other HTTP or unexpected error.
        """
        url = f"{self.base_url}/api/generate"

        payload: dict = {
            "model": self.model,
            "prompt": prompt,
            "stream": True,  # Stream tokens as they are generated
        }

        if system_prompt:
            payload["system"] = system_prompt
        if temperature is not None or max_tokens is not None:
            options: dict = {}
            if temperature is not None:
                options["temperature"] = temperature
            if max_tokens is not None:
                options["num_predict"] = max_tokens
            payload["options"] = options

        logger.info(f"-> Ollama STREAM [{self.model}] | {url}")

        try:
            with requests.post(
                url,
                json=payload,
                timeout=self.timeout,
                stream=True,
            ) as response:
                response.raise_for_status()
                for raw_line in response.iter_lines():
                    if not raw_line:
                        continue
                    try:
                        chunk = json.loads(raw_line)
                        token = chunk.get("response", "")
                        if token:
                            yield token
                        if chunk.get("done", False):
                            logger.info("<- Ollama stream complete")
                            break
                    except json.JSONDecodeError:
                        continue

        except requests.exceptions.ConnectionError:
            msg = (
                f"Cannot connect to Ollama at {self.base_url}. "
                "Please ensure Ollama is running: `ollama serve`"
            )
            logger.error(msg)
            raise ConnectionError(msg)

        except requests.exceptions.Timeout:
            msg = f"Ollama stream timed out after {self.timeout}s."
            logger.error(msg)
            raise TimeoutError(msg)

        except requests.exceptions.HTTPError as exc:
            msg = f"Ollama HTTP error during stream: {exc.response.status_code} — {exc.response.text}"
            logger.error(msg)
            raise RuntimeError(msg)

        except Exception as exc:
            msg = f"Unexpected error during Ollama stream: {exc}"
            logger.exception(msg)
            raise RuntimeError(msg)

    def is_available(self) -> bool:
        """
        Ping the Ollama server to check if it is reachable.

        Returns:
            True if Ollama responds with HTTP 200, False otherwise.
        """
        try:
            response = requests.get(
                f"{self.base_url}/api/tags",
                timeout=5,
            )
            return response.status_code == 200
        except Exception:
            return False
