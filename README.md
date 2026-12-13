# 簡潔記事 PWA

簡單記錄待辦事項、日期與行程的離線優先 PWA，可安裝到手機主畫面。
線上版：<https://yuanting0117a.github.io/simple-diary-pwa/>

## 功能

- 條列視圖、月曆視圖、時間軸、課程表四種檢視方式
- 待辦管理、每週重複、多天一次（區間）事項、完成狀態切換
- 重要日子（倒數／紀錄天數）、隨手寫、倒數計時器、每日問候與天氣
- Emoji 設定（預設與常用清單）
- JSON 完整備份匯出／匯入（合併、取代、匯入為唯讀檢視裝置）
- 手動雲端備份（配對碼上傳／下載，保留 30 天）與雲端推播提醒（皆為選用）
- 匯出全部行程 Markdown（給 AI 整理）、月曆照片、時間軸圖片
- 備份提醒：超過 14 天未備份（或從未備份）且已有資料時，開啟時會提示匯出

## 整合後的新角色（階段 5）

四個專案綜合在一起後，Personal Life OS 是主殼，本 App 是**記事模組的
離線／備份入口**：任務與記事的長期保存與跨裝置同步在主殼，這裡保留
離線快速記事與 JSON 備份／還原。功能尚未完全對等（每週重複、推播提醒、
admin 後臺等仍只有本 App 有），所以**不退役、不轉址**；等主殼對等驗收
通過並經使用者確認後，才討論封存（清單見主殼 `docs/INTEGRATION.md`）。

## 匯入 Personal Life OS（整合階段 3）

在這裡「匯出備份」產生的 JSON，可到 Personal Life OS「設定 → 匯入簡潔記事」
匯入：事項變任務（有日期者同時進行程／月曆）、重要日子變行程、課程與隨手寫
一併匯入，原始備份另存封存，之後可下載還原檔回本 App 匯入。同一份備份重複
匯入不會建立副本。本 App 仍可獨立離線使用，資料格式不變。

## 資料儲存與隱私

- 資料預設只保存在目前瀏覽器／裝置的 `localStorage`，不會自動跨裝置同步。
  主要 key：事項 `LOCAL_DIARY`、重要日子 `SIMPLE_DIARY_IMPORTANT_DATES_V1`、
  隨手寫 `SIMPLE_DIARY_QUICK_NOTE_V1`、預設 Emoji `DEFAULT_EMOJI`、常用 Emoji `EMOJI_PRESETS`。
- ⚠️ 清除瀏覽器網站資料、換手機或換瀏覽器，都可能讓本機資料消失。
  建議定期到「設定」匯出 JSON 備份，並把備份檔放在自己找得到的地方。
- 雲端推播與手動雲端備份是選用功能：只有開啟／上傳時，才會把提醒所需欄位
  或備份內容送到 `push-worker/` 的 Cloudflare Worker。不開啟也能正常使用記事。

## 安裝到手機

使用手機瀏覽器開啟線上版網址：

- iPhone：Safari → 分享 → 加入主畫面
- Android：Chrome → 選單 → 安裝應用程式／加到主畫面

## 本機開發

純靜態網站、無建置步驟。Service Worker 需要 http(s) 環境，不能直接用 `file://` 開：

```bash
python3 -m http.server 8000
# 開啟 http://localhost:8000/
```

## 專案結構

| 路徑 | 說明 |
| --- | --- |
| `index.html` | 主程式（HTML／CSS／JS 單檔） |
| `admin.html`、`admin.webmanifest` | 通知管理後臺（獨立 PWA） |
| `service-worker.js` | 離線快取與推播通知；改版時記得同步更新 `CACHE_NAME` |
| `manifest.json`、`icons/` | 主程式 PWA 設定與圖示（SVG + 192／512 PNG + maskable） |
| `push-worker/` | Cloudflare Worker：雲端推播與手動雲端備份 API |

## 部署到 GitHub Pages

此 Repository 已包含 GitHub Actions 部署流程。到 GitHub 專案的
**Settings → Pages**，將 **Build and deployment → Source** 設為 **GitHub Actions**。
之後推送到 `main` 分支就會自動部署。
