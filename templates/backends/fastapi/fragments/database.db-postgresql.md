- 透過 SQLAlchemy 2 + psycopg 連線 PostgreSQL：`backend/app/db.py` 提供延遲建立的 engine 與
  `get_session` dependency，連線字串一律來自環境變數 {{backendDbEnvVars}}（見 `.env.example`）。
- 結構變更使用 Alembic（遷移檔放在 `backend/alembic/versions/`），依
  `.agents/skills/database-migrations/SKILL.md` 的規則新增，並以 `alembic upgrade head` 套用。
