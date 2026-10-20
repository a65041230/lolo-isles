# 技術計畫：專案骨架（specs/001-project-skeleton）

> 狀態：✅ 已確認（2026-10-20）
> 依據：spec.md（2026-10-20 初稿）、`docs/TECH.md`、`docs/ART.md`

## 1. 做法摘要
把 1.0 的主程式、配音，以及 `check.py`、`build_app.py`、`release.py` 三個工具複製進來，改路徑和存檔前綴，拿掉部署。建置後用 Playwright 和 1.0 並排比對畫面。three.js 先維持 r128（第 7 節），這次不改任何遊戲邏輯。

## 2. 要改的檔案

| 檔案 | 改什麼 |
|---|---|
| `game/lolo-isles.html` | 從 1.0 的 `brain-isle/brain-isle.html` 複製；只改 3 處 `brain-isle:` → `lolo-isles:`（存檔讀、寫各 1 處，家長密碼雜湊 1 處） |
| `game/voice/` | 從 1.0 的 `brain-isle/voice/` 複製（6 個檔，約 5.9 MB） |
| `tools/check.py` | 路徑改成 `game/lolo-isles.html` |
| `tools/build_app.py` | 來源路徑改成 `game/`；其他不變（輸出仍是 `app/www/`，已經在 `.gitignore`） |
| `tools/release.py` | 拿掉 Vercel 部署和網址，只留「檢查 → 建置 → 本機驗證」；部署等 TECH 的 T4 決定 |
| `README.md` | 加上怎麼建置、怎麼在電腦和手機上預覽 |
| `docs/TECH.md`、`docs/ART.md` | 路徑改成 `game/`、`game/assets/`；T1 寫入使用者的決定 |

## 3. 資料與存檔
- 鍵名前綴 `brain-isle:` → `lolo-isles:`，所以新版從全新的存檔開始（D9：不換算 1.0 存檔）。
- 家長密碼雜湊用的前綴也一起改，1.0 設過的密碼不會沿用（新存檔本來就要重新設定）。
- `schemaVersion` 這次不加（存檔格式沒有變）；第一個改存檔格式的功能再加，沒有 `schemaVersion` 的存檔視為第 1 版。

## 4. 素材需求
無。點數合計：0。

## 5. 效能預算
和 1.0 相同。記下建置結果的大小，當作之後「首次載入 3 MB」的基準。

## 6. 風險與對策

| 風險 | 對策 |
|---|---|
| 漏改路徑，建置時還在讀 1.0 的檔案 | 建置後搜尋 `brain-isle`，只允許出現在註解和說明文字 |
| 手機連不上（Windows 防火牆擋住） | 第一次開預覽時，Windows 會跳出「允許存取」視窗，要由你按允許，而且只勾「私人網路」 |
| 區網預覽被同一個網路的人看到 | 只在家裡的 Wi-Fi 用，用完就關；內容是遊戲本身，沒有個資 |

## 7. 研究紀錄：three.js 要不要升級

查詢來源：Context7 的 three.js 官方 Migration Guide（2026-10-20）、npm、jsdelivr。

- 最新版是 r186（npm `three@0.186.1`）。
- r128 → r186 之間，對我們有影響的破壞性變更：

  | 版本 | 變更 | 對我們的影響 |
  |---|---|---|
  | r148 | 移除非模組版的 `examples/js`；`CylinderGeometry`、`ConeGeometry` 的預設分段數變多 | OrbitControls（2 處）要改成 ES 模組；1.0 用了 32 次圓柱和圓錐，沒寫分段數的地方面數會變多、外觀變圓 |
  | r150 → r160 | `three.min.js` 先棄用、r160 移除 | 整個程式要改成 ES 模組＋import map；`build_app.py` 要改成下載模組檔 |
  | r152 | 色彩管理預設開啟，輸出改成 sRGB | 同樣的色碼畫面會不同，所有顏色都要重新比對 |
  | r155 | 燈光改用物理單位 | 1.0 的兩盞燈（半球光 0.75、平行光 1.05）強度要重調 |
  | r163 | 不再支援 WebGL 1 | 只能在支援 WebGL 2 的裝置上跑 |

- **我們需要的功能 r128 都有**：r128 的非模組版 `GLTFLoader.js` 還在（jsdelivr 實測 HTTP 200，約 97 KB），而且支援 meshopt 壓縮（TECH T2 的候選）。
- **相容性**：改成 ES 模組要靠 import map，iPhone／iPad 要 iOS 16.4 以上；WebGL 2 要 iOS 15 以上。孩子常用家裡淘汰下來的舊 iPad，r128 對舊裝置最寬容。
- **建議：先維持 r128，到階段 5（質感與效能）再評估。** 升級的工作量大（模組化、色彩、燈光、幾何預設全部要重新驗證），在 G1 家庭試玩之前看不到好處；需要的 3D 載入功能 r128 都有。G1 試玩時順便記下家庭的裝置型號和系統版本，當作階段 5 決定要不要升級的依據。
- **代價**：新版文件和範例的寫法，r128 不一定有。Claude 寫程式時以 r128 的原始碼為準，不確定時查 jsdelivr 上 `three@0.128.0` 的檔案。

## 8. 上層文件檢查
- [x] 不違反 `CLAUDE.md`：不部署、不 push、不花點數
- [x] 符合 `docs/TECH.md`：TECH 寫的「素材放在旁邊的 `assets/`」具體化成 `game/assets/`（意思相同，路徑更明確）
- [x] 符合 `docs/ART.md`：不涉及畫面
