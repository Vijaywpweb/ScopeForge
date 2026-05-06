from __future__ import annotations

import time

import google.generativeai as genai

from config import GOOGLE_API_KEY


class GeminiProvider:
    def __init__(self) -> None:
        genai.configure(api_key=GOOGLE_API_KEY)

    def call(self, system_prompt: str, user_prompt: str, model: str, max_tokens: int) -> dict:
        started = time.time()
        try:
            generator = genai.GenerativeModel(model)
            response = generator.generate_content(
                system_prompt + "\n\n" + user_prompt,
                generation_config={"max_output_tokens": max_tokens},
            )
            latency_ms = int((time.time() - started) * 1000)
            text = getattr(response, "text", "") or ""
            return {
                "text": text,
                "tokens_used": 0,
                "provider_used": "gemini",
                "model_used": model,
                "latency_ms": latency_ms,
                "cost_estimate": 0.0,
            }
        except Exception:
            raise
