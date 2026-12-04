```yaml
# backend/src/main/resources/application.yml（節錄）
spring:
{{datasourceYamlBlock}}
```

- 若為 `postgresql`：連線資訊一律來自環境變數（{{backendDbEnvVars}}，見 `.env.example`），
  資料存取框架依所選套件（Spring Data JPA 或 MyBatis），使用 Flyway 做結構遷移（遷移檔放在 `backend/src/main/resources/db/migration`，依
  `.agents/skills/database-migrations/SKILL.md` 的規則新增）。
- 若為 `none`：目前後端沒有資料存取層；新增資料庫前請先更新本文件。
