#!/usr/bin/env bash
set -euo pipefail

demo_dir=$(mktemp -d)
export DATABASE_URL="sqlite:///${demo_dir}/demo.db"

python -m uvicorn src.main:app --host 127.0.0.1 --port 8000 &
backend_pid=$!
frontend_pid=

cleanup() {
  if [[ -n "$frontend_pid" ]]; then
    kill "$frontend_pid" 2>/dev/null || true
  fi
  kill "$backend_pid" 2>/dev/null || true
  wait || true
}
trap cleanup EXIT
trap 'exit 143' TERM
trap 'exit 130' INT

python - <<'PY'
from time import monotonic, sleep
from urllib.error import URLError
from urllib.request import urlopen

deadline = monotonic() + 20
while True:
    try:
        with urlopen("http://127.0.0.1:8000/health", timeout=1):
            break
    except (TimeoutError, URLError):
        if monotonic() >= deadline:
            raise
        sleep(0.2)
PY

python load_demo.py --api-url http://127.0.0.1:8000
HOSTNAME=0.0.0.0 PORT="${PORT:-3000}" node /app/frontend/server.js &
frontend_pid=$!
wait -n "$backend_pid" "$frontend_pid"
