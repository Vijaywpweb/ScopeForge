# ScopeForge v5
AI-powered SOW generation. 18 agents, 32 tools, 5 LLM providers.

## Stack
- Frontend: Next.js + TailwindCSS (port 3000)
- Backend: Python FastAPI (port 8000)
- Database: MySQL 8 + ChromaDB (local)

## Quick Start
1. pip install -r requirements.txt
2. cp .env.example .env  (fill at least one LLM provider key)
3. mysql -u root -p < data/mysql_schema.sql
4. uvicorn api.main:app --reload --port 8000
5. npm install && npm run dev
6. Open http://localhost:3000

## Zero-cost mock mode
python scopeforge.py --mock --text "Requirements" --client "Client" --project-type web_app

## Switch LLM provider
Edit .env: LLM_PROVIDER=groq  (free tier available)
Restart backend.
