from __future__ import annotations

import os
import time
from uuid import uuid4

from config import MAX_FILE_MB, RUNS_ACTIVE_DIR
from run_context import RunContext


class OrchestratorAgent:
    def run(self, file_bytes, filename, config, company_profile) -> tuple[RunContext, bytes]:
        _ = config
        if len(file_bytes) > MAX_FILE_MB * 1024 * 1024:
            raise ValueError(f"File exceeds {MAX_FILE_MB}MB limit")

        run_id = f"run_{int(time.time())}_{uuid4().hex[:8]}"
        rc = RunContext(run_id=run_id, company_profile=company_profile)

        ext = os.path.splitext(filename)[1].lower()
        file_type_map = {
            ".pdf": "pdf",
            ".docx": "docx",
            ".xlsx": "xlsx",
            ".xls": "xlsx",
            ".png": "image",
            ".jpg": "image",
            ".jpeg": "image",
            ".wav": "audio",
            ".mp3": "audio",
            ".txt": "text",
        }
        file_type = file_type_map.get(ext, "unknown")
        rc.plan["file_type"] = file_type
        rc.plan["project_type"] = company_profile.get("project_type", "default")
        rc.plan["client_name"] = company_profile.get("client_name", company_profile.get("name", "Unknown Client"))

        os.makedirs(RUNS_ACTIVE_DIR, exist_ok=True)
        rc.save(os.path.join(RUNS_ACTIVE_DIR, f"{run_id}.json"))
        return rc, file_bytes
