- **`./mvnw` 或 `./gradlew` 執行被拒絕（Permission denied）**：
  於 macOS/Linux 執行 `chmod +x backend/mvnw backend/gradlew` 後重試。
- **Gradle 版本下載緩慢或失敗**：`gradlew` 第一次執行需要網路下載對應的 Gradle
  發行版；請確認網路連線，或改用本機已安裝的 Gradle。
- **後端啟動時找不到資料庫**：確認 `database` 選項是否為 `postgresql`，以及
  `.env` 內的連線資訊是否正確、資料庫服務是否已啟動。
- **Eclipse／STS 出現「Build path specifies execution environment JavaSE-21…」或無法編譯**：
  在 Preferences → Java → Installed JREs 加入 JDK 21，並於 Execution Environments 將 JavaSE-21 對應到它，
  再對專案執行 Maven → Update Project 或 Gradle → Refresh Gradle Project。
- **IntelliJ IDEA 匯入後找不到類別或顯示紅字**：確認開啟的是 `backend/`（不是專案根目錄），
  Project SDK 為 JDK 21，然後在 Maven／Gradle 工具視窗按 Reload。
- **IDE 中 Gradle 同步失敗並提到 Java 版本**：Gradle 9 需要以 JDK 17 以上執行，請調整 IDE 的 Gradle JVM 設定。
