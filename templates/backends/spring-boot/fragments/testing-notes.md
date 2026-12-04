- 後端單元測試使用 JUnit 5；Controller 切片測試使用 `@WebMvcTest`；
  需要完整啟動的測試才用 `@SpringBootTest`。
- 預設的應用程式啟動測試刻意排除了資料來源自動設定；資料庫相關功能請新增
  Testcontainers 整合測試（啟動暫時的 PostgreSQL 容器）。
