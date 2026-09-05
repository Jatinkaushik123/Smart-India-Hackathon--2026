#!/usr/bin/env bash
# One-command runner for the MPLAD Fraud Detection app (SIH26102).
# Backend lives in SIH Project/backend; the single frontend is the
# Antigravity Vite app at the repository root.
# Usage: ./run.sh     (Git Bash / WSL / macOS / Linux)
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"   # repository root (Antigravity frontend)
BACKEND="$ROOT/SIH Project/backend"
cd "$BACKEND"

# --- Backend: venv + deps -----------------------------------------------
echo "==> [backend] preparing virtual environment..."
if [ ! -d ".venv" ]; then
  python -m venv .venv
fi

if [ -f ".venv/Scripts/python.exe" ]; then
  VENV_PY="$BACKEND/.venv/Scripts/python.exe"
elif [ -f ".venv/Scripts/python" ]; then
  VENV_PY="$BACKEND/.venv/Scripts/python"
else
  VENV_PY="$BACKEND/.venv/bin/python"
fi

echo "==> [backend] installing dependencies..."
"$VENV_PY" -m pip install -q -r requirements.txt

if [ ! -f "mplad.db" ]; then
  echo "==> [backend] seeding demo dataset + running detection..."
  "$VENV_PY" scripts/seed_db.py
fi

# --- Frontend: deps (Antigravity app at repo root) ------------------------
echo "==> [frontend] installing dependencies..."
cd "$ROOT"
npm install --no-fund --no-audit

# --- Run both ------------------------------------------------------------
echo "==> starting backend (:8000) and frontend (:5173) ..."
(
  cd "$BACKEND"
  "$VENV_PY" -m uvicorn app.main:app --host 127.0.0.1 --port 8000
) &
BACK_PID=$!

(
  cd "$ROOT"
  npm run dev
) &
FRONT_PID=$!

trap 'kill $BACK_PID $FRONT_PID 2>/dev/null || true' EXIT

echo ""
echo "  Backend API:  http://localhost:8000/docs"
echo "  Dashboard:    http://localhost:5173"
echo "  Press Ctrl+C to stop both."
echo ""

wait
