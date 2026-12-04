- 後端測試使用 Vitest + `@nestjs/testing`：單元測試以 `Test.createTestingModule` 建立只含必要
  Provider 的模組；HTTP 層測試以 `createNestApplication()` + supertest 呼叫端點。
- 測試檔與程式碼放在一起，命名為 `*.spec.ts`。
