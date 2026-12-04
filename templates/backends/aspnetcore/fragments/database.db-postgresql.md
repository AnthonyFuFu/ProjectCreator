- 透過 EF Core + Npgsql 連線 PostgreSQL：`backend/src/{{pascalName}}.Api/Data/AppDbContext.cs`，於
  `Program.cs` 以連線字串 `Default` 註冊；本機以外的環境請用環境變數 {{backendDbEnvVars}} 提供
  （見 `.env.example`），`appsettings.json` 只放 `CHANGE_ME` 範例值。
- 結構變更使用 EF Core migrations（`dotnet ef migrations add <Name>`），依
  `.agents/skills/database-migrations/SKILL.md` 的規則新增，並以 `dotnet ef database update` 套用。
