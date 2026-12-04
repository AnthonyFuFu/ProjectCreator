```
backend/
├── {{pascalName}}.slnx                          方案檔（dotnet test 的進入點）
├── global.json                                  .NET SDK 版本
├── src/{{pascalName}}.Api/
│   ├── Program.cs                               組裝服務與中介軟體（預設埠 {{backendDevPort}}）
│   ├── appsettings.json                         設定（Urls、連線字串名稱）
│   └── Controllers/HealthController.cs          GET /api/health
└── tests/{{pascalName}}.Api.Tests/
    └── HealthEndpointTests.cs                   xUnit + WebApplicationFactory
```
