# 技術計畫：原始碼拆檔（specs/011-source-split）

> 狀態：✅ 已確認（2026-10-21）
> 依據：spec.md（2026-10-20 初稿）、`docs/TECH.md`、`docs/ARCHITECTURE.md` 2.1

## 1. 做法摘要
分兩步，每一步都可以單獨驗證：
1. **只切不改**：照原檔現有的區段標題（`// ───── 存檔 ─────` 這類），把 `game/lolo-isles.html` 切成連續的幾段，放進 `game/src/`。HTML 骨架裡留兩個記號，標出樣式和程式要放回去的位置。建置時照 `manifest.txt` 串回來，結果要和原檔**逐字相同**（AC-2）。
2. **加測試**：寫 `tests/`，用 Node 內建的 `vm` 模組把需要的原始檔載入一個沙盒，取出純函式來測。**不用改遊戲程式本身**（不加 `module.exports` 之類的東西）。

## 2. 檔案切法（第一步）

| 原檔行數（約） | 新檔案 | 內容 |
|---|---|---|
| 1～5、301～562 | `game/src/index.html` | 標題、字型、DOM 骨架、three.js 載入；留 `/*@STYLE*/`、`/*@SCRIPT*/` 兩個記號 |
| 7～299 | `game/src/style.css` | 全部樣式 |
| 564～606 | `core/util.js` | 小工具（`$`、亂數、`toast`、雜湊雜訊） |
| 608～706 | `core/save.js` | 存檔、`KID_PROG`、`ROOT_DEFAULTS` |
| 708～735 | `core/catalog.js` | 遊戲目錄 `GAMES`、收費設定、新手示範文字 |
| 737～802 | `core/sound.js` | 即時合成音效與背景音樂 |
| 804～967 | `core/voice.js` | 配音拼盤（`VOICE_SPRITE` 由 `sync_voice.py` 產生的那段也在這裡） |
| 969～1031 | `core/engine.js` | renderer、相機、材質快取、燈光、海面 |
| 1032～1245 | `chars/voxel.js` | 方塊動物、洛洛、燈塔、樹、裝飾 |
| 1246～1460 | `world/hub.js` | 主畫面小島 |
| 1461～1516 | `logic/code.js` | 程式船長的關卡、解題器、最少張數 |
| 1517～1696 | `games/code.js` | 程式船長的場景 |
| …… | 其他遊戲同樣拆成 `logic/`（出題、檢查）和 `games/`（場景、畫面） | |
| 2748～2956 | `core/app.js` | 路由、每日任務、故事線、獎勵、彈窗 |
| 2957～3241 | `parent/*.js` | 家長卡、家長門檻與專區、導覽、商店 |
| 3243～3342 | `core/who.js`、`core/loop.js` | 選人與夥伴、主迴圈與啟動 |

- 實際切點以切的時候的行數為準（1.0d 修正後行數有變）；超過 600 行的就在區段之間再切（AC-1）。
- `manifest.txt` 列出順序，**和原檔的順序完全一樣**，確保全域變數的定義順序不變。
- 切檔用一次性的腳本做（放在暫存資料夾，不進 repo），切完驗證後就不再需要。

## 3. 建置（`tools/build_app.py`）

```
讀 manifest.txt → 依序讀 src 檔 → 樣式放進 /*@STYLE*/、程式放進 /*@SCRIPT*/
→ 寫出 game/lolo-isles.html（給 Artifact 用的片段，Q1：不進 Git）
→ 接著做原本的離線化（下載 three.js、字型子集化、包成完整 HTML）→ app/www/
```

- `release.py` 順序改成：組合 → `check.py` → 離線化 → `check.py --app`。
- `check.py` 不用改：它檢查的就是組好的 `game/lolo-isles.html`。

## 4. 測試（第二步）

```
tests/
  load.mjs              用 vm 把指定的 src 檔串起來執行，回傳指定名字的函式
  code.test.mjs         12 關都解得開；最少張數和精確算法一致（CODE-REVIEW L9 的驗證腳本搬進來）
  pattern.test.mjs      9 種難度各產生 200 題：答案在選項裡、3 個選項互不相同
  shadow.test.mjs       投影方向：正面、右邊、上面各用固定的積木驗證
  build.test.mjs        正面、右側面輪廓（含 1.0d 修正後的方向）；旋轉 90°／180°／270° 判對、鏡像判錯（M10）
  daily.test.mjs        同一天、同一位孩子抽到的任務固定，而且是 3 個不同的遊戲
  save.test.mjs         舊存檔少了欄位時，用預設值補齊
```

- 需要 `THREE` 或 DOM 的程式不測（沙盒裡給最小的假物件就好）；那部分由 Playwright 驗。
- 指令：`node --test "tests/*.test.mjs"`（Node 24 內建，不用安裝套件；直接給資料夾在 Windows 上會被當成檔案）。

## 5. 資料與存檔
不變（同一個 `lolo-isles:` 前綴、`v: 3`）。AC-6 會驗證拆檔前建立的存檔，拆檔後讀得到。

## 6. 素材需求
無。點數：0。

## 7. 效能預算
不變（組出來的檔案和原檔逐字相同）。

## 8. 風險與對策

| 風險 | 對策 |
|---|---|
| 切點切錯，少了或多了幾行 | AC-2 逐字比對；不一樣就不往下做 |
| Windows 換行（CRLF／LF）讓逐字比對失準 | 比對前先統一換行；加 `.gitattributes` 讓 `game/src/` 固定用 LF |
| `sync_voice.py`（之後的配音流程）原本是改單一 HTML 裡的 `VOICE_SPRITE` 段落 | 006 時改成改 `core/voice.js`；這次只在 plan 裡記下來 |
| 以後新增檔案忘了加進 manifest | `build_app.py` 檢查：`src/` 裡有 `.js`／`.css` 卻不在清單上，就報錯 |

## 9. 研究紀錄
- 不需要查新的文件：做法只用到 Python 讀寫檔、Node 內建的 `node:test`、`node:vm`、`node:assert`。
- `vm` 的重點：頂層的 `const` 不會變成全域物件的屬性，所以載入時在程式最後接一行，把要測的名字回傳出來（`;({ solve, compressedLength })`），不用改原始碼。

## 10. 上層文件檢查
- [x] 不違反 `CLAUDE.md`：不部署、不 push、不花點數
- [x] 符合 `docs/TECH.md`：輸出仍是單一 HTML、r128 非模組版（T7 已決定）
- [x] 符合 `docs/ART.md`：不涉及畫面
