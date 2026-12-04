# 後端（Spring Boot）建置與測試；由 scripts/verify/verify.ps1 呼叫，參數為 backend/ 目錄。
param([string]$BackendDir)
Set-Location $BackendDir
if (Test-Path (Join-Path $BackendDir "mvnw.cmd")) {
  & .\mvnw.cmd -B test
} elseif (Test-Path (Join-Path $BackendDir "gradlew.bat")) {
  & .\gradlew.bat test --console=plain
} else {
  Write-Host "找不到 mvnw.cmd/gradlew.bat。"
  exit 2
}
exit $LASTEXITCODE
