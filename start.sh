#!/bin/bash

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$SCRIPT_DIR"
FRONTEND_DIR="$PROJECT_DIR"
BACKEND_DIR="$PROJECT_DIR/BackEnd"
DB_FILE="$BACKEND_DIR/campus.db"

echo "========================================"
echo "  Campus Tour Quick Start"
echo "========================================"
echo

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js is not installed or not in PATH."
  echo "Please install Node.js 18+ first."
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "[ERROR] npm is not available."
  echo "Please reinstall Node.js."
  exit 1
fi

ensure_deps() {
  local dir="$1"
  local label="$2"

  if [ ! -d "$dir/node_modules" ]; then
    echo "[SETUP] Installing $label dependencies..."
    (
      cd "$dir"
      npm install
    )
  else
    echo "[OK] $label dependencies already installed."
  fi
}

ensure_deps "$FRONTEND_DIR" "frontend"
ensure_deps "$BACKEND_DIR" "backend"

mkdir -p "$BACKEND_DIR/uploads"

if [ ! -f "$DB_FILE" ]; then
  echo "[SETUP] Database file not found. Initializing database..."
  (
    cd "$BACKEND_DIR"
    npm run init-db
  )
else
  echo "[OK] Database file already exists."
fi

cleanup() {
  if [ -n "${BACKEND_PID:-}" ]; then
    kill "$BACKEND_PID" 2>/dev/null || true
  fi

  if [ -n "${FRONTEND_PID:-}" ]; then
    kill "$FRONTEND_PID" 2>/dev/null || true
  fi
}

trap cleanup EXIT INT TERM

echo
echo "[1/2] Starting backend in watch mode..."
(
  cd "$BACKEND_DIR"
  npm run dev
) &
BACKEND_PID=$!

sleep 2

echo "[2/2] Starting frontend dev server..."
(
  cd "$FRONTEND_DIR"
  npm run dev
) &
FRONTEND_PID=$!

echo
echo "Launch complete."
echo "Frontend: http://localhost:5173"
echo "Admin:    http://localhost:5173/admin"
echo "Backend:  http://localhost:3000"
echo
echo "If port 5173 is busy, Vite will automatically use another port."
echo "Press Ctrl+C to stop both services."
echo

wait
