from __future__ import annotations

import time

from config import MOCK_MODE
from mocks.mock_preflight import mock_preflight_check


class PreflightError(Exception):
    def __init__(self, service: str, error_code: str = "ERR_015") -> None:
        self.service = service
        self.error_code = error_code
        super().__init__(f"{error_code}: preflight failed for service '{service}'")


def preflight_check_tool(services) -> dict:
    if MOCK_MODE:
        return mock_preflight_check()

    result: dict = {}
    for service in services:
        started = time.time()
        try:
            # Service checks can be expanded here with real probes.
            latency_ms = int((time.time() - started) * 1000)
            result[service] = {"status": "ok", "latency_ms": latency_ms, "error": None}
        except Exception as exc:
            result[service] = {"status": "fail", "latency_ms": int((time.time() - started) * 1000), "error": str(exc)}
            raise PreflightError(service, "ERR_015") from exc

    return result
