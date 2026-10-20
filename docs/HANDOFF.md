# 交接：洛洛的九宮島（lolo-isles）階段 1 開工

> 產生時間：2026-10-20。上一個工作階段很長，從「腦力小島 1.0」一路做到決定重新設計，這份文件給新工作階段接手用。
> **下一個工作階段的重點：新專案 lolo-isles 的階段 1（IP 基礎：角色與品牌）。**

---

## 1. 先讀這些（不要重複問使用者已經決定的事）

| 檔案 | 內容 |
|---|---|
| `C:\慶隆\lolo-isles\CLAUDE.md` | 專案規則（合規紅線、素材費用、測試工具） |
| `C:\慶隆\lolo-isles\docs\SPEC.md` | 要做什麼。**第 13 節是使用者已確認的決定；第 14 節是還沒挑的候選；第 15 節是美術製作流程** |
| `C:\慶隆\lolo-isles\docs\PLAN.md` | 階段 0～6 的任務、完成標準、風險 |
| `C:\Users\a6504\.claude\CLAUDE.md` | 使用者全域規則：主目標是轉職 AI 自動化；台灣繁中；證據標籤；費用、金鑰、push 需同意 |
| `C:\慶隆\claude 益智遊戲開發\PROGRESS.md` | 1.0 的完整開發紀錄與踩過的坑（工作紀錄區很長，需要時再查） |

## 2. 專案位置

| 項目 | 位置 |
|---|---|
| 新專案（本次重點） | `C:\慶隆\lolo-isles`，私人 repo https://github.com/a65041230/lolo-isles （main，已同步） |
| 舊專案 1.0 | `C:\慶隆\claude 益智遊戲開發`，私人 repo https://github.com/a65041230/brain-isle （main，已同步） |
| 1.0 公開試玩 | https://brain-isle.vercel.app （2026-10-20 已部署 P0 修正） |
| 1.0 Artifact（私人） | https://claude.ai/artifact/WLmAwNERfd4kAfPC23EDyB （第 16 版） |
| 1.0 主程式 | `C:\慶隆\claude 益智遊戲開發\brain-isle\brain-isle.html`（單一 HTML，Three.js r128） |
| 1.0 工具 | `tools/check.py`（語法、紅線、SDK、外部網址、[hidden]）、`tools/build_app.py`（離線版＋字型子集化）、`tools/release.py`（檢查→建置→部署 Vercel→比對） |

## 3. 目前狀態

**已完成**
- 1.0：7 個遊戲、家長功能、洛洛＋燈塔故事線、P0 修正（燈塔門檻依年齡、今日任務 3 個、洛洛開場移到第一局後），都已上線。
- 重新設計的 Spec／Plan 寫好並搬到新專案；新專案只有文件，**還沒有任何程式**。

**使用者已決定（詳見 SPEC 第 13 節）**：九宮群島世界觀＋台灣元素、每島第 1 章免費／第 2～3 章 Plus（MVP 期間第 1～2 章免費）、免費版 1 位孩子、配音先用 Magnific、美術用 Magnific 不請插畫師。

**還沒決定（新工作階段第一件事要問）**
1. SPEC 14.1：九座島的台灣主題（使用者還沒回覆是否全用建議欄）。
2. SPEC 14.2：夥伴方案 A 或 B（Claude 推薦 B：台灣黑熊、石虎、台灣藍鵲、綠蠵龜寶寶）與名字。
3. 「九宮島」「洛洛」的商標還沒查到（智慧局系統查詢送不出去）。

## 4. 階段 1 建議的開工順序

1. 用 `/grill-me` 把上面 3 個未決事項問完（每題附建議答案）。
2. 建立 `PROGRESS.md`（照 1.0 的格式：任務表＋工作紀錄＋接手規則）。
3. 把 1.0 的程式和 `tools/` 複製進新專案當起點，`release.py` 的部署網址先拿掉（新專案還沒有部署目標，部署前要問使用者）。
4. **評估 three.js 從 r128 升級**：r128 是 2021 年的版本，新的 skill 和文件多以 r180 以上為準。用 Context7 查升級差異，結論先給使用者再動手。
5. 階段 1.2：**先只做洛洛一個角色**跑完整個素材流程（SPEC 第 15 節），跟 1.0 的方塊洛洛並排截圖給使用者確認，滿意後才做夥伴。

## 5. MCP（使用者層級，2026-10-20 健康檢查都已連線）

| MCP | 用途 | 注意 |
|---|---|---|
| **magnific** | 生圖、圖轉 3D（Meshy、Tripo、Hunyuan、Hi3D、Trellis）、配音 TTS、音樂、影片、轉 SVG、去背、放大 | **每次生成都扣點數**（這個環境沒有啟用無限模式）。2026-10-20 剩約 16 萬點。生成前用 `simulate_cost` 估價、告訴使用者。3D 用低面數引擎：`meshy-t2`（≤15k 面）、`tripo-p1`／`tripo-p2`；不要用 Hi3D、Tripo v3.1（幾十萬面以上） |
| **blender** | 匯入、減面、統一配色、匯出網頁用 3D 檔；Hyper3D 生成；Poly Haven、Sketchfab、Poly Pizza 素材庫 | 要使用者先打開 Blender 並啟用外掛，否則會連不上。先呼叫 `get_addon_status`。Sketchfab 不用非商用授權的模型 |
| **playwright**（新） | 真的跑動畫的瀏覽器測試、截圖 | `@playwright/mcp@0.0.83`，用使用者電腦的 Chrome。用它取代內建瀏覽器做遊戲測試 |
| **context7**（新） | 查 three.js、Capacitor 等最新官方文件 | 免費版有次數限制 |
| 內建瀏覽器（Claude Browser） | 看網頁、手動測試 | **窗格隱藏時 requestAnimationFrame 不會跑**，遊戲動畫測不了，要手動呼叫 `frame()` 或改用 Playwright |
| Claude in Chrome | 使用者自己的 Chrome | 需要使用者登入狀態時才用 |
| scheduled-tasks | 定時任務 | 1.0 的兩個排程都已停用，不要重新啟用 |

## 6. Skill

**使用者層級已安裝**（`C:\Users\a6504\.claude\skills\`；mattpocock/skills 的 7 個是逐檔審閱後手動複製，版本固定 commit `5beb35b`，各資料夾有 `UPSTREAM.md`）：
`teach`、`grill-me`、`grilling`、`handoff`、`prototype`、`wizard`、`diagnosing-bugs`、`tts-batch-sprite`

### 建議下一個工作階段用的 skill
| 時機 | Skill |
|---|---|
| 開工先問清楚 3 個未決事項 | `grill-me`（會用到 `grilling`） |
| 九宮群島地圖、洛洛新樣子的概念測試 | `prototype`（邏輯原型那一支最適合單一 HTML；介面原型那一支是照框架寫的，要調整） |
| 洛洛和夥伴的配音台詞（多句） | `tts-batch-sprite`（使用者的記憶：配音一律整批合成再切段，省點數） |
| 遇到難纏的 bug | `diagnosing-bugs` |
| 要發布 Artifact 頁面 | `artifact-design`（內建） |
| 之後申請 Apple／Google 帳號、設定金鑰 | `wizard`（金鑰只寫進 `.env`，已加進 `.gitignore`） |
| 使用者想學 Python、API 等基礎能力時 | `teach`（另開學習用資料夾，不要放在遊戲專案裡） |
| 下一次交接 | `handoff` |

## 7. 這台電腦的地雷（1.0 開發時踩過）

- **Git Bash 會把 `/c` 改成 `C:/`**：要原樣傳參數時加 `MSYS_NO_PATHCONV=1`。
- **PowerShell 會吃掉 `--`**：`claude mcp add ... -- 指令` 這類要改用 Bash。
- **Python 輸出中文**：先設 `PYTHONIOENCODING=utf-8`，不然會亂碼。
- **本機預覽伺服器**：`python -m http.server --directory "<絕對路徑>"`；頁面要有 `<meta charset="utf-8">`，不然中文亂碼。1.0 的 `brain-isle.html` 是給 Artifact 用的片段（沒有 doctype／charset），直接部署會亂碼，要用 `build_app.py` 產生的 `app/www/`。
- **測存檔**：要透過頁面自己的 `Save` API，不要直接改 localStorage（分頁關閉前的自動存檔會蓋回去）。
- **CSS**：1.0 已加全域 `[hidden]{display:none!important}`，新程式要保留。
- **部署**：`vercel deploy --prod` 會被自動權限擋下，要使用者明確同意才能跑。
- Windows 換行警告（LF→CRLF）可以忽略。

## 8. 使用者偏好（摘要，完整的在全域 CLAUDE.md 與記憶）

- 一律台灣繁體中文，包含按鈕和收尾摘要。
- 常用手機遠端控制（Remote Control）：下一步方塊不一定看得到，問題要寫在最後的訊息裡。
- 每次只推薦一個最有價值的下一步，說明投報率。
- 很在意 token 用量：不要重複讀大檔案、不要重複已經寫在文件裡的內容。
- 對外的動作（push、部署、建立 repo、花點數）要先問；使用者通常會同意，但要問。
- 主目標是轉職 AI 自動化工程師；遊戲是作品之一。基礎能力（Python、資料處理、API）要讓使用者親手寫。

## 9. 舊專案還沒做的（不在這次重點，但別忘了）

PLAN 的階段 0 在舊專案做：可安裝、離線也能玩（PWA）、家長回饋卡、家庭試玩。家庭試玩要使用者自己找 2～3 個家庭。
