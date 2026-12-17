#!/usr/bin/env bash
set -euo pipefail
export FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
export FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000
node tools/seed-live-emulator.mjs
npm run preview -- --host 127.0.0.1 --port 4173 > /tmp/crodyto-e2e-preview.log 2>&1 &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT
for i in $(seq 1 40); do
 if curl -fsS http://127.0.0.1:4173/ >/dev/null; then break; fi
 sleep 1
done
if ! curl -fsS http://127.0.0.1:4173/ >/dev/null; then cat /tmp/crodyto-e2e-preview.log; exit 1; fi
python3 tools/live_firebase_emulator_smoke.py
