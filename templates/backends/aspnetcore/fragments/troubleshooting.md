- **`dotnet` 找不到或版本不符**：安裝 {{backendRequirements}}，並確認 `dotnet --list-sdks`
  有 10.0 系列（`global.json` 允許同一主版本內較新的 SDK）。
- **還原套件失敗**：`dotnet restore` 需要連線 nuget.org（或公司內部的 NuGet 鏡像）。
- **連接埠 {{backendDevPort}} 已被占用**：修改 `appsettings.json` 的 `Urls` 或設定 `ASPNETCORE_URLS`，並同步調整前端的代理設定。
