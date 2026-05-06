from __future__ import annotations

import json
import os
import time

from config import RUNS_ACTIVE_DIR


class TaskTrackerAgent:
    def get_path(self, run_id) -> str:
        os.makedirs(RUNS_ACTIVE_DIR, exist_ok=True)
        return os.path.join(RUNS_ACTIVE_DIR, f"{run_id}_tasks.json")

    def start(self, run_id, task_list) -> str:
        path = self.get_path(run_id)
        payload = {"run_id": run_id, "started_at": time.time(), "tasks": task_list, "updates": []}
        with open(path, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
        return path

    def update(self, run_id, step, status, start_t, notes="", score=None) -> None:
        path = self.get_path(run_id)
        if not os.path.exists(path):
            self.start(run_id, [])
        with open(path, "r", encoding="utf-8") as f:
            payload = json.load(f)
        payload.setdefault("updates", []).append(
            {
                "step": step,
                "status": status,
                "start_t": start_t,
                "end_t": time.time(),
                "notes": notes,
                "score": score,
            }
        )
        with open(path, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
