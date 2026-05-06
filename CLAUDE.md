# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ScopeForge is an AI-powered Statement of Work (SOW) generation pipeline. It accepts multi-format input files (PDF, DOCX, XLSX, images, audio, text) and produces validated SOW documents via a sequential multi-agent pipeline, with real-time progress streaming to a Next.js frontend.

## Commands

### Backend (Python)
```bash
# Start the FastAPI server
uvicorn api.main:app --reload

# Run the pipeline directly (CLI mode)
python scopeforge.py

# Run tests (directory is present but empty currently)
pytest tests/
```

### Frontend (Next.js)
```bash
cd frontend
npm run dev       # Development server (default: http://localhost:3000)
npm run build     # Production build
npm run lint      # ESLint
```

### Environment Setup
Copy `.env` and fill in API keys and database credentials. The key setting is:
```
MOCK_MODE=True   # Set to False to use real LLM providers and databases
```

## Architecture

### Agent Pipeline (`scopeforge.py`)
The core of the system is a 10-step sequential agent pipeline. Each step receives and mutates a `RunContext` dataclass (defined in `run_context.py`) that carries all state through the pipeline:

```
PreflightAgent → OrchestratorAgent → PlannerAgent → DocParserAgent
→ TaskCreatorAgent → ChunkerAgent → KBRetrieverAgent → SemanticCacheAgent
→ TemplateFetcherAgent → DataLookupAgent
→ [SOWDrafterAgent → ValidatorAgent → RetryCoordinatorAgent] × MAX_RETRIES
→ FormatterAgent → AuditLoggerAgent
```

### Agents (`agents/`)
Each agent is a self-contained class with a `run(ctx: RunContext)` method. Agents call tools from `tools/` and do not perform I/O or LLM calls directly. The draft-validate-retry loop repeats up to `MAX_RETRIES` (default 3) until the score exceeds `MATCH_THRESHOLD` (default 0.80).

### Tools (`tools/`)
Stateless utilities called by agents:
- `llm_provider_router.py` — Routes LLM calls across providers with circuit breaker and fallback chain
- `chroma_tools.py` — Chromadb vector store operations
- `db_tools.py` — MySQL CRUD operations
- `output_tools.py` — Scoring (cosine similarity + keyword coverage) and Excel generation
- `semantic_cache_tool.py` — Embedding-based SOW cache lookup
- `dfd_generator_tool.py` — Mermaid Data Flow Diagram generation
- `providers/` — One file per LLM provider (anthropic, openai, gemini, groq, huggingface)

### Mock System (`mocks/`)
When `MOCK_MODE=True` in `config.py`/`.env`, every tool is replaced with a mock counterpart that returns hardcoded data without external calls. This is the default for development. Each real tool has a corresponding `mock_*.py`.

### Configuration (`config.py`)
Single source of truth for all constants. Key settings:
- `LLM_PROVIDER` — Primary provider (default: `"anthropic"`)
- `LLM_FALLBACK_ORDER` — Ordered list of fallback providers
- `LLM_MODEL_MAP` — Maps provider + task type → model name
- `MATCH_THRESHOLD = 0.80` — Min score to accept a generated SOW
- `CACHE_HIT_THRESHOLD = 0.85` / `CACHE_PARTIAL_THRESHOLD = 0.65` — Semantic cache thresholds
- `MAX_RETRIES = 3` — Draft-validate retry limit
- `CIRCUIT_BREAKER_FAIL_LIMIT = 2` — LLM provider failures before circuit opens

### API (`api/`)
FastAPI application split across:
- `main.py` — App setup, CORS, SSE streaming endpoint, generation routes
- `admin_routes.py` — Config and user management
- `llm_routes.py` — Provider health, model listing, test calls
- `analytics_routes.py` — Reporting and statistics

Progress is streamed to the frontend via SSE at `GET /api/generate/{run_id}/stream`. Background pipeline execution is managed via Python threads.

### Frontend (`frontend/`)
Next.js 14 app-router application with pages: `generate/`, `analytics/`, `kb/`, `library/`, `progress/`, `settings/`. Uses Recharts for charts and Mermaid for DFD rendering. Calls backend at the FastAPI server URL.

## Validation Scoring

The `ValidatorAgent` produces a composite score:
- **Cosine Similarity** (60% weight): TF-IDF similarity between generated SOW and reference documents
- **Keyword Coverage** (40% weight): Presence of required domain keywords
- `score = (cosine * 0.6) + (keyword_coverage * 0.4)`

## Data Directories

| Path | Purpose |
|------|---------|
| `data/templates/` | SOW templates by project type |
| `data/mysql_schema.sql` | DB schema (run to initialize MySQL) |
| `data/seed_sows/` | Sample SOWs for knowledge base seeding |
| `runs/active/` | In-progress run state JSON files |
| `runs/failed/` | Failed run artifacts |
| `runs/tasksheets/` | Generated Excel task sheets |
| `output/` | Final SOW Excel files |
| `chroma_db/` | Chromadb persistent vector store |
