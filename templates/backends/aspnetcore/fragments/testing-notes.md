- 後端測試使用 xUnit v3 + `WebApplicationFactory<Program>`：以記憶體內的 TestServer 呼叫 API，
  不需要啟動伺服器；需要替換服務時覆寫 `ConfigureWebHost` 中的 DI 註冊。
- 測試專案放在 `backend/tests/`，於 `backend/` 執行 `dotnet test` 會建置並執行方案內所有測試。
