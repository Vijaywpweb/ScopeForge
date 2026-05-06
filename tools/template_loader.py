from __future__ import annotations

import json
import os

from config import MOCK_MODE, TEMPLATES_DIR

_HARDCODED_TEMPLATE = {
    "sections": [
        "Executive Summary",
        "Scope of Work",
        "Deliverables",
        "Project Timeline",
        "Commercial Terms",
        "Assumptions",
        "Risks & Mitigations",
        "Acceptance Criteria",
        "Appendix",
        "Technology Stack",
        "Data Flow Diagram",
    ],
    "required_fields": ["client_name", "project_type", "timeline", "budget"],
    "format_rules": {"max_tokens": 1800, "language": "professional", "numbering": True},
}


def template_loader(project_type, templates_dir=None) -> dict:
    if MOCK_MODE:
        return _HARDCODED_TEMPLATE

    base_dir = templates_dir or TEMPLATES_DIR
    specific = os.path.join(base_dir, f"{project_type}.json")
    default = os.path.join(base_dir, "default.json")

    for path in [specific, default]:
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            continue
    return _HARDCODED_TEMPLATE
