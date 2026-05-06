from __future__ import annotations

from run_context import RunContext
from tools.template_loader import template_loader


class TemplateFetcherAgent:
    def run(self, project_type, rc: RunContext) -> tuple[dict, RunContext]:
        template = template_loader(project_type)
        rc.plan["template"] = template
        return template, rc
