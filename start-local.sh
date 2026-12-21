#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
command -v java >/dev/null || { echo "Install Java 21+ before running."; exit 1; }
command -v node >/dev/null || { echo "Install Node.js 20.9+ before running."; exit 1; }
command -v npm >/dev/null || { echo "Install npm before running."; exit 1; }
if [ ! -d "$ROOT/frontend/node_modules" ]; then
  echo "Installing frontend dependencies…"
  (cd "$ROOT/frontend" && npm ci)
fi
(cd "$ROOT/backend" && exec java -jar dist/mentordesk.jar) &
BACKEND_PID=$!
cleanup(){ kill "$BACKEND_PID" "${FRONTEND_PID:-}" 2>/dev/null || true; }
trap cleanup EXIT INT TERM
echo "Waiting for backend..."
for i in {1..45}; do
  if curl -fsS "http://localhost:${PORT:-8080}/api/health" >/dev/null 2>&1; then break; fi
  if ! kill -0 "$BACKEND_PID" 2>/dev/null; then echo "Backend stopped. Check Java version and port 8080."; exit 1; fi
  sleep 1
done
if ! curl -fsS "http://localhost:${PORT:-8080}/api/health" >/dev/null 2>&1; then
  echo "Backend did not become healthy"; exit 1
fi
echo "Starting frontend at http://localhost:3000"
(cd "$ROOT/frontend" && exec npm run dev) &
FRONTEND_PID=$!
wait "$FRONTEND_PID"
