# 專案規則：洛洛的九宮島

- 介面、文件、回覆一律台灣繁體中文。
- 先讀 `PROGRESS.md`（現在在哪、下一步）；需要時再讀 `docs/SPEC.md`（做什麼）和 `docs/PLAN.md`（階段）。Spec 與實作衝突時，先問使用者，不要自己改方向。

## 規格驅動開發（流程與範本：`specs/README.md`）
- 功能要先有使用者確認過的 `spec.md` 和 `plan.md`，才寫程式、才花 Magnific 點數。錯字、bug 修正、不改行為的整理例外，但要記在 PROGRESS。
- 外觀照 `docs/ART.md`，技術照 `docs/TECH.md`；要偏離先問。
- 每完成一個任務：驗證、標證據（PASS／FAIL／NOT TESTED／BLOCKED）、更新 `tasks.md` 和 `PROGRESS.md`。

## 合規（不可違反）
1. 不放任何第三方 SDK（廣告、數據分析、錯誤回報都不行）。
2. 孩子資料只有暱稱與年齡層，只存在裝置上。
3. 購買、外部連結、設定都在家長密碼後面；對孩子不顯示價格。
4. 說明文字不寫「提升 IQ、開發右腦、鍛鍊前額葉、治療 ADHD、保證成績進步、激發音樂天分」。
5. 不對孩子使用 AI 聊天；不用連續登入懲罰、付費抽獎、限時倒數。

## 素材與費用
- 圖片、3D、配音用 Magnific MCP；整理與匯出用 Blender MCP。
- Magnific 每次生成都會扣點數：生成前先估點數並告訴使用者。
- 不用 Sketchfab 上非商用授權的模型；場景材質優先 Poly Haven（CC0）。

## 開發
- 沿用腦力小島 1.0 的技術：Three.js r128（升級評估中，見 `docs/TECH.md` T1）、建置成單一 HTML＋`assets/` 素材、Capacitor 打包。
- 原始碼在 `game/src/`：**先看 `game/src/manifest.txt` 找檔案**，只讀相關的檔。新增檔案要加進 manifest（順序＝全域變數的定義順序）。`game/lolo-isles.html` 是建置結果，不要直接改。
- 改完：`python tools/build_app.py --assemble-only` 組合、`node --test "tests/*.test.mjs"` 跑測試；發布前 `python tools/release.py`。
- 測試用 Playwright MCP（真的跑動畫）；查 three.js／Capacitor 文件用 Context7。
- 部署到公開網址、push、建立新的雲端資源之前，先取得使用者同意。
