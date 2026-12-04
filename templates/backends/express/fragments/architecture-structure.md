```
backend/src/
├── server.ts          啟動程式（預設埠 {{backendDevPort}}，可用 PORT 覆寫）
├── app.ts             createApp()：組裝 middleware 與路由（不 listen，方便測試）
├── app.test.ts        以 supertest 測試 HTTP 行為
└── routes/
    └── health.ts      GET /api/health
```
