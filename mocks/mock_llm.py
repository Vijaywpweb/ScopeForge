from __future__ import annotations


DEMO_SOW_LOW = """
Executive Summary
Acme Corp requests a scoped implementation for a fintech customer operations portal that unifies onboarding, ticketing, and compliance workflows in one web interface. This low-coverage draft intentionally focuses on the core value proposition and omits several formal sections required for production delivery. The objective is to provide a baseline Statement of Work artifact for downstream validation and retry logic. The first milestone is environment setup, repository structure, and integration guardrails for internal quality checks. The second milestone is a lightweight end-to-end flow with mocked connectors and role-aware screens.

Scope of Work
The team will deliver a starter platform with secure sign-in, customer record views, and a ticket workflow for service agents. The scope includes frontend module scaffolding, backend service contracts, and a minimal persistence strategy for controlled demos. Integrations with external KYC and payment systems are represented by adapters and fixtures, not full production connectors. A traceable change log and run metadata record will be captured for each generated output. Initial analytics include run counts, average generation score, and retry attempt visibility.

Project Timeline
Week one covers requirement normalization, architecture checkpoints, and acceptance criteria alignment. Week two covers implementation of baseline pages, service endpoints, and structured logging. Week three covers defect hardening, quality review, and release packaging for demonstration. Daily standups and twice-weekly stakeholder checkpoints are assumed throughout the engagement.

Commercial Terms
The estimate is based on a blended delivery team and assumes client-side turnaround for approvals within one business day. Budget excludes third-party subscription costs, managed infrastructure fees, and long-term support contracts. Any material scope expansion will be documented through a change request with revised estimates. Billing is monthly with milestone-linked invoicing and a seven-day payment window.
""".strip()


DEMO_SOW_MED = """
Executive Summary
This medium-coverage Statement of Work describes a phased delivery of a fintech operations platform for Acme Corp. The program aims to reduce processing delays, improve quality controls, and centralize workflow visibility for leadership teams. The proposed implementation uses a modular architecture with strict interfaces between ingestion, planning, generation, validation, and delivery layers. The solution prioritizes auditable outputs, repeatable retries, and transparent provider routing to support compliance expectations.

Scope of Work
Delivery includes requirements parsing, semantic retrieval from prior projects, template-driven drafting, dynamic pricing estimation, and final output packaging. The core run pipeline will track each step with structured status updates and agent-level telemetry. The user interface supports document upload, live progress, and retrieval of generated SOW artifacts. Backend orchestration supports retries, fallback providers, and cache-aware acceleration paths.

Deliverables
Deliverables include a production-ready run orchestration service, reusable template repository, default pricing seeds, and dashboard-ready audit datasets. The team also provides a task sheet export, validation report payloads, and provider activity logs for each run. Technical handoff includes deployment notes, operating assumptions, and initial monitoring hooks.

Project Timeline
The project runs in five weeks. Week one finalizes requirements and baseline architecture. Week two implements ingestion, plan creation, and cache lookup. Week three enables drafting, DFD generation placeholder support, and task decomposition. Week four hardens validation workflows and operational telemetry. Week five focuses on UAT, remediation, and release readiness.

Commercial Terms
Rates are based on standard delivery assumptions with predictable review turnaround from client stakeholders. Costs can vary if additional integrations or compliance controls are introduced after signoff. Payment schedule is milestone-based with acceptance on agreed quality thresholds.

Assumptions
Client provides sample requirement documents and one decision-maker for signoffs. Required API keys and database credentials are available before implementation starts. Security review can be completed within the planned timeline.

Risks & Mitigations
Model response variance is mitigated via retries and fallback provider routing. Schedule risk from unclear requirements is mitigated by early checkpoints and explicit acceptance criteria. Integration risk is contained through adapter patterns and mock-first validation.

Acceptance Criteria
The run completes within configured timeout under normal conditions. Generated output includes required sections with target quality score. Task validations pass threshold checks and produce traceable audit records.
""".strip()


DEMO_SOW_HIGH = """
Executive Summary
This high-coverage Statement of Work defines the design and implementation of Acme Corp's multi-agent SOW generation platform for fintech delivery programs. The engagement establishes a robust pipeline that transforms raw requirement inputs into validated, auditable SOW outputs with explicit cost and quality metadata. The solution is designed for repeatability, operational clarity, and resilient LLM routing under variable provider performance.

Scope of Work
The scope includes requirement ingestion, semantic context retrieval, cache similarity assessment, plan construction, task decomposition, SOW drafting, DFD generation, pre/post validation, and deliverable publication. The platform supports structured retries, threshold-based failover, and activity logs for governance and analysis.

Deliverables
Core deliverables include orchestrator modules, provider routing utilities, template assets, data schema scripts, and mock-ready subsystems for zero-API testing. Secondary deliverables include task sheet outputs, run context snapshots, and audit event records suitable for dashboard consumption.

Project Timeline
Week one: requirements and architecture alignment.
Week two: ingestion, retrieval, and cache modules.
Week three: planner, drafter, and task creator rollout.
Week four: validation, retry handling, and provider logs.
Week five: UAT, stabilization, and release handoff.

Commercial Terms
Commercial estimates use a standard tier pricing baseline and may adjust for enterprise security requirements, custom integration depth, and accelerated delivery windows. Billing is milestone-linked and tied to acceptance checkpoints.

Assumptions
Client provides representative documents, sandbox credentials, and timely approvals. Stakeholders are available for weekly review checkpoints. Required infrastructure and secrets management controls are provisioned before production rollout.

Risks & Mitigations
Provider instability risk is mitigated via fallback order and circuit-breaker safeguards. Data quality risk is mitigated through preflight checks and validation scoring. Scope drift risk is mitigated through change control and signed acceptance criteria.

Acceptance Criteria
All required sections are present, validation scores exceed configured thresholds, retry behavior is deterministic, and run/audit artifacts are saved in expected storage paths.

Appendix
Appendix includes task taxonomy, retry policy details, fallback provider matrix, sample output schemas, and operational runbook excerpts for support teams.

Technology Stack
The reference stack includes FastAPI services, MySQL storage, ChromaDB semantic retrieval, Python orchestration modules, and a Next.js frontend. Observability includes structured logs, latency metrics, and provider cost tracking.

Data Flow Diagram
[DFD_PLACEHOLDER]
Inputs are parsed, embedded, compared against semantic cache, routed through planner and drafter agents, validated in post-processing, then stored and exposed to user-facing views.
""".strip()


def mock_llm_generate(attempt: int = 1) -> dict:
    if attempt <= 1:
        return {"sow_text": DEMO_SOW_LOW, "tokens_used": 750, "model_used": "mock", "provider_used": "mock"}
    if attempt == 2:
        return {"sow_text": DEMO_SOW_MED, "tokens_used": 900, "model_used": "mock", "provider_used": "mock"}
    return {"sow_text": DEMO_SOW_HIGH, "tokens_used": 1050, "model_used": "mock", "provider_used": "mock"}


def mock_dfd_generator() -> dict:
    return {
        "dfd_mermaid": "graph LR\n  User([User])-->|submits|Parser\n  Parser-->|embeds|ChromaDB[(ChromaDB)]\n  SOWDrafter-->|calls|LLMRouter\n  LLMRouter-->|routes|AnthropicAPI([API])",
        "entities": ["User", "Admin"],
        "processes": ["Parser", "SOWDrafter", "LLMRouter"],
        "data_stores": ["ChromaDB", "MySQL"],
        "flows": ["User→Parser", "Parser→ChromaDB"],
    }
