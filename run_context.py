from __future__ import annotations

import json
import time
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any


@dataclass
class RunContext:
    run_id: str
    start_time: float = field(default_factory=time.time)
    timeout_sec: int = 600
    error_log: list[dict[str, str]] = field(default_factory=list)
    current_step: str = ""
    retry_count: int = 0
    plan: dict[str, Any] = field(default_factory=dict)
    company_profile: dict[str, Any] = field(default_factory=dict)
    cache_result: dict[str, Any] = field(default_factory=dict)
    task_list: list[Any] = field(default_factory=list)
    task_log: list[Any] = field(default_factory=list)
    provider_log: list[dict[str, Any]] = field(default_factory=list)

    def log_error(self, code: str, message: str, agent: str) -> None:
        self.error_log.append(
            {
                "timestamp": str(time.time()),
                "code": code,
                "message": message,
                "agent": agent,
            }
        )

    def update_step(self, step: str) -> None:
        self.current_step = step
        print(f"[{self.run_id}] step -> {step}")

    def is_timed_out(self) -> bool:
        return (time.time() - self.start_time) > self.timeout_sec

    def log_provider(
        self,
        task_type: str,
        provider: str,
        model: str,
        tokens: int,
        cost: float,
        latency_ms: int,
    ) -> None:
        self.provider_log.append(
            {
                "timestamp": str(time.time()),
                "task_type": task_type,
                "provider": provider,
                "model": model,
                "tokens": tokens,
                "cost": cost,
                "latency_ms": latency_ms,
            }
        )

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    def save(self, path: str) -> None:
        out_path = Path(path)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(self.to_dict(), indent=2), encoding="utf-8")
