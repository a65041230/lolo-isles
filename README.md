# 洛洛的九宮島（腦力小島 2.0 重新設計）

給台灣 5～10 歲孩子的 3D 腦力冒險：跟著老海龜洛洛，點亮九宮格上的九座島，每座島練一種能力。沒有廣告、不收集孩子資料，家長看得到孩子在練什麼。

目前狀態：**階段 1 進行中**（1.0 程式已搬過來、拆成模組並有自動測試）。進度見 [`PROGRESS.md`](PROGRESS.md)。

前身是已經能玩的[腦力小島 1.0](https://github.com/a65041230/brain-isle)（[線上試玩](https://brain-isle.vercel.app)）。

## 這個作品展示什麼

這個 repo 的重點是：怎麼把一個做得出來的原型，整理成可以長期開發的產品。

- **先寫規格再動手**：每個功能都先寫規格、計畫、任務和驗收條件，才開始做（`specs/`）。
- **改版前先審查**：先做程式碼深度審查、產品經理審視和架構設計（`docs/CODE-REVIEW.md`、`docs/PM-REVIEW.md`、`docs/ARCHITECTURE.md`）。
- **拆檔加測試**：1.0 是一個大 HTML 檔，現在拆成 32 個檔案，補上 29 項純邏輯自動測試，並用瀏覽器做冒煙測試（快速確認主要畫面能正常運作）。
- **角色美術流程**：AI 設定圖 → 3D 模型 → 用 Blender 腳本整理，每項素材的來源和花費都記在 `assets/LEDGER.md`。

![1.0 和拆檔後的畫面逐一對照（每兩張一組）](specs/001-project-skeleton/evidence/compare-1.0-vs-new.png)

## 文件
- [`docs/SPEC.md`](docs/SPEC.md)：要做成什麼樣子（IP、遊戲結構、免費與 Plus、畫面、合規）
- [`docs/PLAN.md`](docs/PLAN.md)：分階段怎麼做
- [`docs/ART.md`](docs/ART.md)：美術設計規範（風格、色票、角色規格、AI 生成規則、驗收清單）
- [`docs/TECH.md`](docs/TECH.md)：技術基準與待決定的技術問題
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)：改版架構（章節介面、角色模組、九宮地圖、存檔 v3、效能預算）
- [`docs/CODE-REVIEW.md`](docs/CODE-REVIEW.md)：1.0 程式碼深度審查（問題清單與處理順序）
- [`docs/PM-REVIEW.md`](docs/PM-REVIEW.md)：產品經理審視與待決定事項（D1～D11）
- [`docs/ENGAGEMENT-PLAN.md`](docs/ENGAGEMENT-PLAN.md)：讓孩子想玩、家長想要的企劃（親子互動模式、D12～D18）
- [`docs/CREATIVE-STUDIO.md`](docs/CREATIVE-STUDIO.md)：創作工作坊（彩沙畫等 13 種創作玩具）企劃（D19～D22）
- [`docs/GROWTH-PROFILE.md`](docs/GROWTH-PROFILE.md)：九宮能力圖、興趣地圖、成長曲線、🧩 邏輯 × 🎨 創意兩大區塊（D23～D26、D31、D32）
- [`docs/ANIMAL-ALBUM.md`](docs/ANIMAL-ALBUM.md)：島上動物圖鑑（解鎖、特長、互動、看真的照片）（D27～D30、D33～D35）
- [`specs/README.md`](specs/README.md)：規格驅動開發的流程與範本
- [`CLAUDE.md`](CLAUDE.md)：給開發工作階段的專案規則

## 檔案位置
- `game/src/`：遊戲原始碼，分成 `core/`（存檔、聲音、3D 引擎、主迴圈）、`logic/`（出題、解題、判定的純函式）、`games/`（各遊戲的場景）、`world/`、`chars/`、`parent/`。**組合順序在 `game/src/manifest.txt`**，新增檔案要加進去。
- `game/lolo-isles.html`：建置結果（由 `game/src/` 組合，不進 Git；給 Artifact 用的片段格式）
- `game/voice/`：配音；`game/assets/`：之後的 3D、圖片素材
- `tools/`：`build_app.py`（組合＋建置離線版到 `app/www/`；`--assemble-only` 只組合）、`check.py`（檢查）、`release.py`（組合＋檢查＋建置＋檢查，不部署）
- `tests/`：純邏輯的自動測試（Node 內建，不用安裝套件）；`tests/playwright/`：給 Playwright MCP 跑的瀏覽器檢查

## 測試
```bash
node --test "tests/*.test.mjs"
```

- 純邏輯測試：2026-12-03 用 Node 24 執行，29/29 PASS。
- 瀏覽器冒煙測試：拆檔（`specs/011-source-split/`）完成時用 Playwright 跑過，驗收條件 AC-1～AC-7 PASS。
- 還沒有部署，也還沒有真人試玩。

## 本機預覽（電腦和手機）
先建置：

```bash
python tools/release.py
```

再開預覽伺服器（在專案根目錄執行，用完按 Ctrl+C 關掉）：

```bash
python -m http.server 8123 --bind 0.0.0.0 --directory app/www
```

- 電腦：打開 http://localhost:8123
- 手機（連同一個 Wi-Fi）：打開 `http://<電腦的區網 IP>:8123`。IP 用 `ipconfig` 找「IPv4」那一行（例如 192.168.0.10）。
- 第一次開的時候，Windows 可能會問要不要讓 Python 通過防火牆：只勾「私人網路」。
- 只在家裡的 Wi-Fi 用；同一個網路的人都打得開這個網址。

## AI 協助說明

| 部分 | 誰做的 |
|---|---|
| 產品方向、各企劃待決定事項（D1～D35）的決定 | 作者 |
| 規格、程式、測試、審查文件 | Claude（Anthropic）。每個 commit 都有標註（Claude Opus 5.5） |

## 我做的

（留給作者填寫）
