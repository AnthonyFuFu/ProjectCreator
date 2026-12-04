#!/usr/bin/env bash
# 後端（FastAPI）建立虛擬環境、安裝相依套件並執行測試；由 scripts/verify/verify.sh 呼叫。
set -uo pipefail
cd "$1" || exit 2
PY="${PYTHON:-python3}"
if [ ! -x .venv/bin/python ]; then
  "$PY" -m venv .venv || exit $?
fi
.venv/bin/python -m pip install --disable-pip-version-check -q -r requirements-dev.txt && .venv/bin/python -m pytest -q
