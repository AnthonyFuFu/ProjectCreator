# 一鍵執行後端與前端的建置/測試驗證，並印出實際結果（不假設成功）。
$ErrorActionPreference = "Continue"

$RootDir = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$BackendDir = Join-Path $RootDir "backend"
$FrontendDir = Join-Path $RootDir "frontend"

$overallSuccess = $true

Write-Host "== 後端驗證 (backend/) =="
$mvnw = Join-Path $BackendDir "mvnw.cmd"
$gradlew = Join-Path $BackendDir "gradlew.bat"
if (Test-Path $mvnw) {
  Push-Location $BackendDir
  & $mvnw -B test
  $backendStatus = $LASTEXITCODE
  Pop-Location
} elseif (Test-Path $gradlew) {
  Push-Location $BackendDir
  & $gradlew test --console=plain
  $backendStatus = $LASTEXITCODE
  Pop-Location
} else {
  Write-Host "找不到可執行的 mvnw.cmd/gradlew.bat，略過後端驗證。"
  $backendStatus = 2
}
if ($backendStatus -eq 0) {
  Write-Host "後端驗證：成功"
} else {
  Write-Host "後端驗證：失敗或略過（exit code $backendStatus）"
  $overallSuccess = $false
}

Write-Host ""
Write-Host "== 前端驗證 (frontend/) =="
if (Test-Path $FrontendDir) {
  Push-Location $FrontendDir
  npm install
  npm test
  $frontendStatus = $LASTEXITCODE
  Pop-Location
} else {
  Write-Host "找不到 frontend/ 目錄，略過前端驗證。"
  $frontendStatus = 2
}
if ($frontendStatus -eq 0) {
  Write-Host "前端驗證：成功"
} else {
  Write-Host "前端驗證：失敗或略過（exit code $frontendStatus）"
  $overallSuccess = $false
}

Write-Host ""
if ($overallSuccess) {
  Write-Host "全部驗證通過。"
  exit 0
} else {
  Write-Host "有驗證項目失敗或被略過，請檢視上方輸出。"
  exit 1
}
