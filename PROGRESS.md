# 洛洛的九宮島：開發進度

> 每次接手的工作階段：先讀這份，再做「下一步」。做完更新任務狀態和工作紀錄。
> 開發流程是規格驅動開發，見 `specs/README.md`。

## 基本資料
- repo：`a65041230/lolo-isles`（私人，main）
- 文件：`docs/SPEC.md`（做什麼）、`docs/PLAN.md`（階段）、`docs/ART.md`（美術）、`docs/TECH.md`（技術）、`docs/PM-REVIEW.md`（審視與待決定事項）
- 前身：腦力小島 1.0，`C:\慶隆\claude 益智遊戲開發`（`a65041230/brain-isle`），公開試玩 https://brain-isle.vercel.app
- 部署：新專案還沒有部署目標（部署前要問使用者）
- 交接紀錄：`docs/HANDOFF.md`（2026-10-20）；這台電腦的地雷在它的第 7 節

## 接手規則
1. 只做「下一步」；做完驗證，附證據標籤（PASS／FAIL／NOT TESTED／BLOCKED）。
2. push、部署、花 Magnific 點數、建立雲端資源前，先問使用者。
3. 不重複讀大檔案；1.0 的細節需要時再查 1.0 的 `PROGRESS.md`。

## 下一步
1. **使用者**：手機連家裡 Wi-Fi，打開 `http://192.168.0.10:8123` 玩一題（001 的 AC-5）。預覽伺服器怎麼開見 README。
2. **使用者**：用手機聽配樂試聽頁 https://claude.ai/artifact/AyHDij3z25TxYsQTF8rybu ，回覆喜歡哪些、要改哪些（`specs/012-music` 的 Q1～Q4）。
3. **使用者**：確認 `specs/011-source-split` 的 Q1、Q2；確認 `specs/002-lolo-character/spec.md` 的 Q1～Q5。
4. **Claude**：011 確認後照 `specs/011-source-split/tasks.md` 拆檔。

## 階段 1 任務
狀態：⬜ 未開始　🟨 進行中　✅ 完成　⛔ 卡住

| # | 任務 | 規格 | 狀態 | 完成標準 |
|---|---|---|---|---|
| 1.0a | 文件與規格驅動開發骨架 | — | ✅ 2026-10-20 | ART、TECH、PM-REVIEW、specs 範本、PROGRESS |
| 1.0b | 搬 1.0 程式與 `tools/` | 001 | 🟨 剩手機實測 | 本機可以玩；`check.py` 通過；沒有部署網址 |
| 1.0c | three.js 升級評估 | 001 | ✅ 2026-10-20 | 維持 r128，階段 5 再評估 |
| 1.0d | 小修正（CODE-REVIEW 的 M2、M4、M5、M9、L1、L5、L6） | — | ✅ 2026-10-20 | Playwright 驗證全部 PASS（CODE-REVIEW 第 6 節） |
| 1.0e | 原始碼拆檔（T7 ✅） | 011 | 📝 規格和計畫待確認 | 組回來的檔案和拆檔前逐字相同；純邏輯有自動測試 |
| 1.1 | 角色設定定稿 | 002、003 | 🟨 名字、口頭禪、島主已定（D1）；表情表待做 | 寫進 SPEC 4.2，使用者確認 |
| 1.2 | 洛洛新模型 | 002 | ⬜ | 四種表情、眨眼、點頭、跳；和 1.0 方塊洛洛並排截圖 |
| 1.2b | 素材檢查工具（**使用者**親手寫，D5） | 002 | ⬜ | 讀 `.glb`，檢查面數、檔案大小、節點命名 |
| G1 | 家庭試玩閘門（D3） | — | ⬜ | 2～3 個家庭看過洛洛和九宮地圖概念圖 |
| 1.3 | 四個夥伴 | 003 | ⬜ | 各 4 種表情、2 個招牌動作 |
| 1.4 | 好朋友陪玩 | 004 | ⬜ | 7 個遊戲都接上 |
| 1.5 | 自製圖示（程式畫 SVG，D4） | 005 | ⬜ | 介面上沒有 emoji |
| 1.6 | 招牌旋律與音效 | 006 | ⬜ | 過關、點亮、得到卡片各有固定聲音 |
| 1.7 | 配音授權確認 | 006 | ⬜ | 條款記進來源紀錄 |

## 工具狀態（2026-10-20 檢查）
| 工具 | 狀態 | 備註 |
|---|---|---|
| context7 | PASS | 實際查詢有回傳 |
| playwright | PASS | 輸出在 `.playwright-mcp/`（已加進 .gitignore） |
| blender | BLOCKED | 要先打開 Blender 並啟用外掛 |
| magnific | 已改裝到使用者層級 | 原本只裝在 1.0 專案；重開工作階段後才能用 |
| skill | PASS | 8 個都有安裝；`grill-me`、`handoff`、`teach` 只能由使用者用 `/指令` 啟動 |

## 工作紀錄

### 2026-10-20
- 接手交接檔；開啟 Remote Control（手機可以看到工作階段）。
- 使用者決定夥伴用方案 B（SPEC 第 13 節）。
- Magnific MCP 原本只設定在 1.0 專案，改裝到使用者層級。
- 產品經理審視 SPEC、PLAN、IP：修正前後不一致的地方（SPEC、PLAN 升到 v0.2），新增 `docs/PM-REVIEW.md`（D1～D11 待決定）、`docs/ART.md`、`docs/TECH.md`、`specs/`（流程與 4 個範本）、本檔案；`CLAUDE.md` 加入規格驅動開發規則。還沒有寫任何程式。
- 使用者同意 D1～D11 全部照建議，已寫進各文件；文件做本機 commit（使用者：一個大階段完成後再 push）。
- 寫 `specs/001-project-skeleton` 的規格、計畫、任務，含 three.js 升級評估；使用者確認 Q1～Q3 照建議（維持 r128、程式放 `game/`、配音進 Git）。
- 實作 001：搬程式、配音、三個工具；存檔前綴改 `lolo-isles:`；`release.py` 拿掉部署。驗收 AC-1～AC-4、AC-6 PASS，AC-5 等手機實測（細節見 `specs/001-project-skeleton/tasks.md`）。
- 高階模型深度審查（使用者要求）：逐行讀完 1.0 程式 3,342 行，用 Node 精算、Playwright 量測、讀 MP3 檔頭驗證。產出 `docs/CODE-REVIEW.md`（高 3、中 9、低 9）、`docs/ARCHITECTURE.md`（改版架構、效能預算、順序）、`specs/002-lolo-character/spec.md` 草稿；TECH 新增待決定 T7（原始碼拆檔）。沒有修改程式。
- 使用者決定 T7 要做；寫 `specs/011-source-split` 的規格、計畫、任務，等確認。
- 查 Magnific 官方文件（2026-10-20）：網頁版 Premium+／Pro 方案大部分圖片模型無限生成、不扣點，但「透過 MCP 生成」明列不在無限範圍內；3D、配音在哪裡做都扣點（Tripo P1 約 775 點）。分工寫進 ART 第 11 節：設定圖由使用者在網頁版開 Unlimited 生成，MCP 只做 3D、配音、讀取生成紀錄。002 的點數上限建議改成 3,000。
- 1.0d 小修正完成（M2、M4、M5、M9、L1、L5、L6），`release.py` 全部通過，Playwright 驗證全部 PASS。
- 使用者回報手機實測可以玩 → 001 AC-5 PASS，001 完成。
- 使用者發現方塊建築師不接受轉方向的答案 → 新增 `buildMatches()`（旋轉 4 個方向任一符合就對、鏡像不算），Playwright 三個階段全部 PASS（CODE-REVIEW M10）。
- 使用者要求以專業標準重新創作配樂 → 寫 `specs/012-music` 規格草稿、做試聽頁原型（7 首原創曲，洛書數字對應五聲音階），用離線渲染量測調整混音後發布成私人 Artifact。設計時發現背景音樂會干擾記憶小島「只聽聲音」模式（CODE-REVIEW M11）。

### 2026-10-21
- 使用者發現題目會被作答區蓋住、要拉遠才看得到 → 量測 6 種螢幕尺寸：程式船長最後一關在小手機 100% 被蓋住、影子偵探 9～15%。改成依題目大小自動擺到作答區上方，作答區變高時自動重算；程式船長格數多時只畫下一個空格。重測 72 種組合全部 0%（CODE-REVIEW M12，回歸腳本 `tests/playwright/measure-cover.js`）。
- 注意：預覽伺服器沒有關快取，手機可能還在用舊版，要重新整理（必要時網址後面加 `?v=2`）。
