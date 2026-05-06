from __future__ import annotations

import time

from openai import OpenAI

from config import OPENAI_API_KEY


class OpenAIProvider:
    def __init__(self) -> None:
        self.client = OpenAI(api_key=OPENAI_API_KEY)

    def call(self, system_prompt: str, user_prompt: str, model: str, max_tokens: int) -> dict:
        started = time.time()
        try:
            response = self.client.chat.completions.create(
                model=model,
                max_tokens=max_tokens,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            )
            latency_ms = int((time.time() - started) * 1000)
            tokens_used = 0
            if response.usage:
                tokens_used = (response.usage.prompt_tokens or 0) + (response.usage.completion_tokens or 0)
            text = response.choices[0].message.content if response.choices else ""
            return {
                "text": text or "",
                "tokens_used": tokens_used,
                "provider_used": "openai",
                "model_used": model,
                "latency_ms": latency_ms,
                "cost_estimate": 0.0,
            }
        except Exception:
            raise
