# 後端（Node.js）安裝、編譯與測試；由 scripts/verify/verify.ps1 呼叫，參數為 backend/ 目錄。
param([string]$BackendDir)
Set-Location $BackendDir
npm install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm test
exit $LASTEXITCODE
