- 透過 TypeORM 連線 PostgreSQL：`backend/src/database/database.module.ts`，連線字串一律來自
  環境變數 {{backendDbEnvVars}}（見 `.env.example`），`synchronize` 固定為 `false`。
- 結構變更使用 TypeORM migrations（放在 `backend/src/database/migrations/`），依
  `.agents/skills/database-migrations/SKILL.md` 的規則新增，並以 `npm run migration:run` 套用。
