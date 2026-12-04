# 後端（ASP.NET Core）還原、編譯與測試；由 scripts/verify/verify.ps1 呼叫，參數為 backend/ 目錄。
param([string]$BackendDir)
Set-Location $BackendDir
dotnet test
exit $LASTEXITCODE
