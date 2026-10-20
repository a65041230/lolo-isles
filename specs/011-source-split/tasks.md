# 任務：原始碼拆檔（specs/011-source-split）

> 規則：一次做一個任務；做完馬上驗證、打勾、更新 `PROGRESS.md`。`[P]` 表示可以和其他 `[P]` 任務同時做。
> **spec.md 和 plan.md 經使用者確認後才開始。**

## 一致性檢查（開工前）
- [x] spec.md 的每條 AC 都有對應的任務（AC-1：T1｜AC-2：T1、T3｜AC-3：T4｜AC-4、AC-5：T6｜AC-6：T7｜AC-7：T8）
- [x] 每個任務都對得到 AC
- [x] 沒有違反 `CLAUDE.md`、`docs/TECH.md`、`docs/ART.md`

## 任務

| # | 任務 | AC | 驗證方式 | 狀態 | 證據 |
|---|---|---|---|---|---|
| T1 | 一次性腳本照區段切檔，產生 `game/src/`、`manifest.txt`、`index.html` 樣板 | AC-1、AC-2 | 每個檔 ≤ 600 行 | ⬜ | |
| T2 | `build_app.py` 加「組合」步驟；`src/` 有檔案不在清單上就報錯 | AC-2、AC-3 | 能組出 `game/lolo-isles.html` | ⬜ | |
| T3 | 逐字比對：組出來的檔案和拆檔前一樣 | AC-2 | 換行統一後 SHA-256 相同 | ⬜ | |
| T4 | `release.py` 改順序；`.gitignore` 加 `game/lolo-isles.html`（Q1）；`.gitattributes` 固定 `game/src/` 用 LF | AC-3 | `python tools/release.py` 全部通過 | ⬜ | |
| T5 | 刪掉 repo 裡舊的 `game/lolo-isles.html`（改成建置結果） | AC-2 | `git status` 只看到刪除；建置後檔案回來 | ⬜ | |
| T6 [P] | `tests/`：載入工具和 6 組測試 | AC-4、AC-5 | `node --test tests/` 全部通過 | ⬜ | |
| T7 [P] | Playwright：主畫面和 7 個遊戲、存檔沿用 | AC-6 | 沒有頁面錯誤；舊存檔讀得到 | ⬜ | |
| T8 | 文件：README、TECH、CLAUDE.md、ARCHITECTURE、PROGRESS | AC-7 | 文件 | ⬜ | |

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
| AC-7 | NOT TESTED | |
