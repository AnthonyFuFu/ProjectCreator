#!/usr/bin/env bash
# 一鍵執行後端與前端的建置/測試驗證，並印出實際結果（不假設成功）。
set -uo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

overall_status=0

echo "== 後端驗證 (backend/) =="
if [ -x "$BACKEND_DIR/mvnw" ]; then
  (cd "$BACKEND_DIR" && ./mvnw -B test)
  backend_status=$?
elif [ -x "$BACKEND_DIR/gradlew" ]; then
  (cd "$BACKEND_DIR" && ./gradlew test --console=plain)
  backend_status=$?
else
  echo "找不到可執行的 mvnw/gradlew，略過後端驗證。"
  backend_status=2
fi
if [ "$backend_status" -eq 0 ]; then
  echo "後端驗證：成功"
else
  echo "後端驗證：失敗或略過（exit code $backend_status）"
  overall_status=1
fi

echo
echo "== 前端驗證 (frontend/) =="
if [ -d "$FRONTEND_DIR" ]; then
  (cd "$FRONTEND_DIR" && npm install && npm test)
  frontend_status=$?
else
  echo "找不到 frontend/ 目錄，略過前端驗證。"
  frontend_status=2
fi
if [ "$frontend_status" -eq 0 ]; then
  echo "前端驗證：成功"
else
  echo "前端驗證：失敗或略過（exit code $frontend_status）"
  overall_status=1
fi

echo
if [ "$overall_status" -eq 0 ]; then
  echo "全部驗證通過。"
else
  echo "有驗證項目失敗或被略過，請檢視上方輸出。"
fi
exit $overall_status
