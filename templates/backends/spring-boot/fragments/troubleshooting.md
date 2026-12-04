- **`./mvnw` 或 `./gradlew` 執行被拒絕（Permission denied）**：
  於 macOS/Linux 執行 `chmod +x backend/mvnw backend/gradlew` 後重試。
- **Gradle 版本下載緩慢或失敗**：`gradlew` 第一次執行需要網路下載對應的 Gradle
  發行版；請確認網路連線，或改用本機已安裝的 Gradle。
- **後端啟動時找不到資料庫**：確認 `database` 選項是否為 `postgresql`，以及
  `.env` 內的連線資訊是否正確、資料庫服務是否已啟動。
