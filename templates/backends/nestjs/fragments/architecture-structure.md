```
backend/src/
├── main.ts                        啟動程式（ESM，預設埠 {{backendDevPort}}，可用 PORT 覆寫）
├── app.module.ts                  根模組，匯入各功能模組
└── health/
    ├── health.module.ts           健康檢查功能模組
    ├── health.controller.ts       GET /api/health
    ├── health.service.ts          健康檢查邏輯（透過 DI 注入 Controller）
    └── health.controller.spec.ts  Controller 單元測試與 HTTP 測試（supertest）
```
