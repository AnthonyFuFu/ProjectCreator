```
backend/
├── app/
│   ├── main.py              create_app()：組裝 FastAPI 應用程式（uvicorn 進入點 app.main:app）
│   └── routers/
│       └── health.py        GET /api/health（Pydantic 回應模型）
├── tests/
│   └── test_health.py       pytest + TestClient
├── requirements.txt         執行期相依套件
└── requirements-dev.txt     測試／開發用相依套件
```
