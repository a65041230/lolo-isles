# 技術基準 v0.1

> 2026-10-20。每個功能的技術計畫（`specs/NNN-*/plan.md`）都以這份為前提；要改這份，先問使用者。
> 第 1 節是 1.0 的事實（2026-10-20 查過程式碼）；第 2 節是新專案的做法；第 3 節是還沒決定的技術問題。

## 1. 1.0 的現況（起點）

| 項目 | 1.0 做法 |
|---|---|
| 主程式 | `brain-isle/brain-isle.html`：單一 HTML，約 220 KB；沒有 doctype 和 charset（是給 Artifact 用的片段） |
| 3D | Three.js r128＋OrbitControls（非模組版的 `examples/js`），從 cdnjs、jsdelivr 載入 |
| 字型 | Google Fonts：Noto Sans TC、Fredoka |
| 離線版 | `tools/build_app.py` 產生 `app/www/`：把 three.js 和字型下載到本機，字型做子集化（只留用到的字） |
| 配音 | 外部資料夾 `brain-isle/voice/`；`sync_voice.py` 同步，建置時複製 |
| 存檔 | `localStorage`，鍵名前綴 `brain-isle:`；透過頁面的 `Save` API 讀寫 |
| 收費設定 | `GAMES` 表（`plan`、`freeStages`）＋`TRIAL_OPEN` 開關 |
| 檢查與發布 | `tools/check.py`（語法、紅線字詞、SDK、外部網址、`[hidden]`）；`tools/release.py`（檢查 → 建置 → 部署 Vercel → 比對） |
| CSS | 全域 `[hidden]{display:none!important}` |

## 2. 新專案的做法

- **程式**：原始碼在 `game/src/`（照 `manifest.txt` 的順序組合，T7／specs/011），建置出一個 HTML 檔 `game/lolo-isles.html`（建置結果，不進 Git）；**素材放在旁邊**：配音 `game/voice/`、3D 和圖片 `game/assets/`，用到才載入。1.0 的配音已經這樣做，現在只是把 3D 和圖片也比照辦理。AI 原始檔和來源紀錄放根目錄的 `assets/`（不上線）。
- **建置與預覽**：`python tools/release.py`（檢查＋建置＋檢查，不部署）；預覽方式見 README。建置結果基準（2026-10-20）：`index.html` 223 KB，加上 three.js、字型約 1.2 MB；配音另外 5.9 MB。
- **3D 檔格式**：glTF 2.0 二進位檔（`.glb`）。尺寸、面數、命名見 `docs/ART.md` 第 4 節。
- **首次載入 ≤ 3 MB**（SPEC 9）：包含程式、three.js、字型、洛洛和孩子選的好朋友。其他夥伴、各島素材、配音，進入時才載入。
- **存檔**：鍵名前綴改成 `lolo-isles:`；存檔裡加 `schemaVersion`（存檔格式的版本號），之後改格式都要寫換算程式並測試。
- **收費**：章節設定集中在一個表；MVP 期間第 1～2 章免費（SPEC 8.2.1），用一個設定切換。
- **測試**：`tools/check.py`＋純邏輯的 `node --test "tests/*.test.mjs"`（只用 Node 內建模組）＋Playwright MCP（真的跑動畫、截圖；`tests/playwright/smoke.js` 跑主畫面和 7 個遊戲）。內建瀏覽器的窗格隱藏時，動畫不會跑。
- **部署**：還沒有部署目標；`release.py` 先拿掉部署網址，要部署前先問使用者。
- **不加任何第三方 SDK**；外部網址只允許 three.js 和字型的 CDN（離線版要全部放在本機）。

## 3. 待決定的技術問題

| # | 問題 | 狀態 | 備註 |
|---|---|---|---|
| T1 | three.js 要不要從 r128 升級 | ✅ 維持 r128（使用者 2026-10-20 確認） | 階段 5 再評估，依 G1 試玩家庭的裝置型號和系統版本決定。評估內容見 `specs/001-project-skeleton/plan.md` 第 7 節。寫程式時以 r128 原始碼為準；載入 3D 用 r128 非模組版的 `GLTFLoader.js` |
| T2 | `.glb` 的壓縮方式 | 待定 | 候選：gltfpack（meshopt 壓縮）、只做量化。要確認選定版本的 GLTFLoader 支援；Draco 的解碼器比較大，不優先 |
| T3 | 表情怎麼做 | 待定（在洛洛的技術計畫決定） | 換貼圖或換形狀 |
| T4 | 部署目標和網址 | 待定（部署前問使用者） | |
| T5 | 1.0 的存檔要不要換算 | ✅ 不換算（D9） | 新專案的存檔從頭開始 |
| T6 | Magnific 原始檔要不要進 Git | 待定（第一次生成時決定） | 檔案大的話，改用本機備份或 Git LFS（Git 的大檔案擴充） |
| T7 | 原始碼拆成多個檔案、建置時組回單一 HTML | ✅ 完成（specs/011，2026-10-21） | 每次接手只讀相關的檔案、純邏輯可以自動測試；輸出仍是單一 HTML、r128 非模組版。設計見 `docs/ARCHITECTURE.md` 2.1，規格見 `specs/011-source-split` |

改版的整體架構（章節介面、角色模組、九宮地圖、存檔 v3、測試、效能預算）見 `docs/ARCHITECTURE.md`；1.0 程式碼的問題清單見 `docs/CODE-REVIEW.md`。
