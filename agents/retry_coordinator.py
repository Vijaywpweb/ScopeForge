from __future__ import annotations

from config import MATCH_THRESHOLD, MAX_RETRIES
from run_context import RunContext


class RetryCoordinatorAgent:
    def run(self, score_dict, attempt, rc: RunContext) -> tuple[bool, str, RunContext]:
        score = float(score_dict.get("score", 0.0))
        if score < MATCH_THRESHOLD and attempt < MAX_RETRIES:
            feedback = (
                f"Improve coverage and structure. Current score={score:.2f}, "
                f"missing sections={score_dict.get('missing_sections', [])[:5]}"
            )
            return True, feedback, rc
        return False, "", rc
