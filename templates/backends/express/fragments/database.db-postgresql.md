- 透過 node-postgres（`pg`）連線 PostgreSQL：`backend/src/db.ts` 提供延遲建立的連線池，連線字串
  一律來自環境變數 {{backendDbEnvVars}}（見 `.env.example`）。
- 結構變更使用 node-pg-migrate 的 SQL 遷移檔（放在 `backend/migrations/`），依
  `.agents/skills/database-migrations/SKILL.md` 的規則新增，並以 `npm run migrate up` 套用。
