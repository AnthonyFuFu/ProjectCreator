- **安裝相依套件時出現「requires a different Python」**：FastAPI 需要 {{backendRequirements}}；
  刪除 `backend/.venv` 後改用較新的 Python 重建（例如 `python3.12 -m venv .venv`）。
- **`ModuleNotFoundError: No module named 'app'`**：請在 `backend/` 目錄下執行 pytest 或 uvicorn。
- **連接埠 {{backendDevPort}} 已被占用**：以 `--port` 改用其他埠，並同步調整前端的代理設定。
