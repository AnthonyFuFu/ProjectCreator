需要 {{backendRequirements}}。

```bash
cd backend
./mvnw -v        # Maven：確認可以啟動（會下載 Maven 本體至 ~/.m2/wrapper，需一次網路）
```

> 若此專案選擇的建置工具是 Gradle，請改用 `./gradlew`（Windows 用 `gradlew.bat`）
> 取代 `./mvnw` 指令，例如 `./gradlew -v`。本專案的建置工具：`{{buildTool}}`。
