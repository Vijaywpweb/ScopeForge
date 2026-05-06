#!/bin/bash
echo "Starting ScopeForge backend..."
uvicorn api.main:app --reload --port 8000 &
BACKEND_PID=$!
echo "Starting Next.js frontend..."
cd frontend && npm run dev &
FRONTEND_PID=$!
echo "Backend PID: $BACKEND_PID  Frontend PID: $FRONTEND_PID"
echo "Open http://localhost:3000"
wait
