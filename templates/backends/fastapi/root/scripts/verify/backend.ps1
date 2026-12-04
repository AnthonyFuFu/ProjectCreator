# 後端（FastAPI）建立虛擬環境、安裝相依套件並執行測試；由 scripts/verify/verify.ps1 呼叫。
param([string]$BackendDir)
Set-Location $BackendDir
$venvPython = Join-Path $BackendDir ".venv\Scripts\python.exe"
if (-not (Test-Path $venvPython)) {
  python -m venv .venv
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
& $venvPython -m pip install --disable-pip-version-check -q -r requirements-dev.txt
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& $venvPython -m pytest -q
exit $LASTEXITCODE
