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
| T1 | 一次性腳本照區段切檔，產生 `game/src/`、`manifest.txt`、`index.html` 樣板 | AC-1、AC-2 | 每個檔 ≤ 600 行 | ✅ | PASS：32 個檔，最長 `style.css` 295 行 |
| T2 | `build_app.py` 加「組合」步驟；`src/` 有檔案不在清單上就報錯 | AC-2、AC-3 | 能組出 `game/lolo-isles.html` | ✅ | PASS：`--assemble-only` 組出 3405 行；故意放一個沒列的檔，回報錯誤並結束碼 1 |
| T3 | 逐字比對：組出來的檔案和拆檔前一樣 | AC-2 | 換行統一後 SHA-256 相同 | ✅ | PASS：兩邊都是 `8e53b2db…9ff4eeb` |
| T4 | `release.py` 改順序；`.gitignore` 加 `game/lolo-isles.html`（Q1）；`.gitattributes` 固定 `game/src/` 用 LF | AC-3 | `python tools/release.py` 全部通過 | ✅ | PASS：組合 → 檢查（5 項）→ 離線化 → 檢查離線版（5 項）全部通過 |
| T5 | 刪掉 repo 裡舊的 `game/lolo-isles.html`（改成建置結果） | AC-2 | `git status` 只看到刪除；建置後檔案回來 | ✅ | PASS：`git rm --cached`，本機檔案由建置產生 |
| T6 [P] | `tests/`：載入工具和 6 組測試 | AC-4、AC-5 | `node --test "tests/*.test.mjs"` 全部通過 | ✅ | PASS：29 項全過；故意改壞「重複最多幾次」和右側面方向，4 項變失敗（測試抓得到），已還原。沒有 `package.json` |
| T7 [P] | Playwright：主畫面和 7 個遊戲、存檔沿用 | AC-6 | 沒有頁面錯誤；舊存檔讀得到 | ✅ | PASS：`tests/playwright/smoke.js`。之前版本建立的存檔（1 位孩子）原樣讀到；7 個遊戲都進得去、場景有物件；沒有頁面錯誤（只有本機伺服器沒有 `favicon.ico` 的 404，拆檔前就有）；主畫面截圖正常 |
| T8 | 文件：README、TECH、CLAUDE.md、ARCHITECTURE、PROGRESS | AC-7 | 文件 | ✅ | PASS：另外修了 ART 色票的位置 |

狀態：⬜ 未開始　🟨 進行中　✅ 完成　⛔ 卡住

## 驗收結果

| AC | 結果 | 依據 |
|---|---|---|
| AC-1 | PASS | 最長 295 行 |
| AC-2 | PASS | SHA-256 相同 |
| AC-3 | PASS | `release.py` 全部通過 |
| AC-4 | PASS | 29 項測試全過，而且改壞會失敗 |
| AC-5 | PASS | 只用 `node:test`、`node:vm`、`node:assert`、`node:fs`；沒有 `package.json` |
| AC-6 | PASS | Playwright：舊存檔讀得到、7 個遊戲沒有頁面錯誤 |
| AC-7 | PASS | README、TECH、CLAUDE.md、ARCHITECTURE、ART、PROGRESS |
