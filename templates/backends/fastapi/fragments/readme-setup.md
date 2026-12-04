需要 {{backendRequirements}}。

```bash
cd backend
python3 -m venv .venv                      # Windows：python -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
                                           # Windows：.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
```

> 若預設的 `python3` 版本低於 3.11，請改用指定版本建立虛擬環境，例如 `python3.12 -m venv .venv`。
