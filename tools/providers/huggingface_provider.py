from __future__ import annotations

import time

from huggingface_hub import InferenceClient

from config import HUGGINGFACE_API_KEY


class HuggingFaceProvider:
    def __init__(self) -> None:
        self.client = InferenceClient(token=HUGGINGFACE_API_KEY)

    def call(self, system_prompt: str, user_prompt: str, model: str, max_tokens: int) -> dict:
        started = time.time()
        try:
            prompt = system_prompt + "\n\n" + user_prompt
            response = self.client.text_generation(prompt=prompt, model=model, max_new_tokens=max_tokens)
            latency_ms = int((time.time() - started) * 1000)
            text = response if isinstance(response, str) else str(response)
            return {
                "text": text,
                "tokens_used": 0,
                "provider_used": "huggingface",
                "model_used": model,
                "latency_ms": latency_ms,
                "cost_estimate": 0.0,
            }
        except Exception:
            raise
