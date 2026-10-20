# 任務：專案骨架（specs/001-project-skeleton）

> 規則：一次做一個任務；做完馬上驗證、打勾、更新 `PROGRESS.md`。`[P]` 表示可以和其他 `[P]` 任務同時做。
> **spec.md 和 plan.md 經使用者確認後才開始。**

## 一致性檢查（開工前）
- [x] spec.md 的每條 AC 都有對應的任務（AC-1：T1、T5｜AC-2：T3｜AC-3：T4｜AC-4：T2、T6｜AC-5：T7｜AC-6：T8）
- [x] 每個任務都對得到 AC
- [x] 沒有違反 `CLAUDE.md`、`docs/TECH.md`、`docs/ART.md`

## 任務

| # | 任務 | AC | 驗證方式 | 狀態 | 證據 |
|---|---|---|---|---|---|
| T1 | 複製主程式和配音到 `game/` | AC-1 | 和 1.0 的檔案雜湊值一致（改前綴之前） | ⬜ | |
| T2 | 存檔前綴改 3 處 | AC-4 | 搜尋 `brain-isle:` 結果為 0 | ⬜ | |
| T3 [P] | 複製 `check.py`、`build_app.py`，改路徑 | AC-2 | `python tools/check.py` 通過 | ⬜ | |
| T4 [P] | 複製 `release.py`，拿掉部署 | AC-3 | 搜尋 `vercel` 結果為 0；執行後沒有部署 | ⬜ | |
| T5 | 建置、本機預覽；Playwright 跑主畫面和 7 個遊戲，和 1.0 並排截圖 | AC-1 | 截圖 | ⬜ | |
| T6 | 測存檔隔離 | AC-4 | Playwright：1.0 那筆存檔沒變，新版是全新開始 | ⬜ | |
| T7 | 區網預覽，寫進 README；使用者用手機實測 | AC-5 | 使用者回報 | ⬜ | |
| T8 | 更新 TECH（T1 的決定、路徑）、ART（路徑）、PROGRESS | AC-6 | 文件 | ⬜ | |

狀態：⬜ 未開始　🟨 進行中　✅ 完成　⛔ 卡住

## 驗收結果
| AC | 結果 | 依據 |
|---|---|---|
| AC-1 | NOT TESTED | |
| AC-2 | NOT TESTED | |
| AC-3 | NOT TESTED | |
| AC-4 | NOT TESTED | |
| AC-5 | NOT TESTED | |
| AC-6 | NOT TESTED | |
