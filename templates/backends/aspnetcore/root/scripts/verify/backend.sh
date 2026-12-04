#!/usr/bin/env bash
# 後端（ASP.NET Core）還原、編譯與測試；由 scripts/verify/verify.sh 呼叫，參數為 backend/ 目錄。
set -uo pipefail
cd "$1" || exit 2
dotnet test
