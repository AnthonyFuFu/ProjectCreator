#!/usr/bin/env bash
# 後端（Spring Boot）建置與測試；由 scripts/verify/verify.sh 呼叫，參數為 backend/ 目錄。
set -uo pipefail
cd "$1" || exit 2
if [ -x ./mvnw ]; then
  ./mvnw -B test
elif [ -x ./gradlew ]; then
  ./gradlew test --console=plain
else
  echo "找不到可執行的 mvnw/gradlew（可執行 chmod +x mvnw gradlew 後重試）。"
  exit 2
fi
