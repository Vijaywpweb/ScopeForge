from __future__ import annotations

import time

import anthropic

from config import ANTHROPIC_API_KEY


class AnthropicProvider:
    def __init__(self) -> None:
        self.client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)

    def call(self, system_prompt: str, user_prompt: str, model: str, max_tokens: int) -> dict:
        started = time.time()
        try:
            response = self.client.messages.create(
                model=model,
                max_tokens=max_tokens,
                system=system_prompt,
                messages=[{"role": "user", "content": user_prompt}],
            )
            latency_ms = int((time.time() - started) * 1000)
            input_tokens = getattr(response.usage, "input_tokens", 0)
            output_tokens = getattr(response.usage, "output_tokens", 0)
            text = ""
            if response.content:
                text = "".join(getattr(block, "text", "") for block in response.content)
            return {
                "text": text,
                "tokens_used": input_tokens + output_tokens,
                "provider_used": "anthropic",
                "model_used": model,
                "latency_ms": latency_ms,
                "cost_estimate": input_tokens * 0.000003 + output_tokens * 0.000015,
            }
        except Exception:
            raise
