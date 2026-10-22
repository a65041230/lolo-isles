# 素材規格：洛洛（3D 角色）

> 所屬功能：specs/002-lolo-character
> 類型：角色 3D
> 狀態：待生成（使用者 2026-10-22 同意用 Magnific MCP 試做，**上限 2,000 點**）

## 1. 用途
主畫面小島上的主角（放大後約佔畫面寬度 1/8），之後的九宮地圖、結局、App 圖示也用同一隻。家庭試玩（G1）的主角。

## 2. 外觀
- 依據：`docs/ART.md` 第 1、2、4、5 節
- 一定要有：綠蠵龜老爺爺；**四片鰭**（不是陸龜的腳）；四腳著地、圓滾滾、頭比較大、可以抬頭；殼約佔身體六成；白色粗眉毛、白鬍子、小圓眼鏡（木框）
- 洛書點點：**不靠 AI 畫**。設定圖只要殼面乾淨或有 3×3 大格紋，45 個點點由 Blender 腳本精確放上去
- 不要：拐杖、長袍、道士帽、衝浪板、太陽眼鏡；寫實皮膚紋理、牙齒；圖上的文字

## 3. 規格
| 項目 | 規格 |
|---|---|
| 格式 | `.glb` |
| 面數 | 總數 ≤ 5,000（身體 ≤ 3,800） |
| 檔案大小上限 | 300 KB（不用 Draco） |
| 節點命名 | 依 ART 第 4 節（加上 plan 第 10 節 Q1 的補充） |
| 原點、方向、高度 | 原點在腳底中心、面向 +Z、高度 1.0 |
| 顏色 | 一個材質＋頂點色，顏色換成色票裡最接近的 |

## 4. 製作方式
| 步驟 | 工具／引擎 | 參考圖 | 預估點數 |
|---|---|---|---|
| 1 設定圖 | Magnific MCP，一般圖片模型、1K；一張圖排 2×2 四個版本 | — | 約 5～100 |
| 2 切成四張 | `images_split_grid` | 步驟 1 | 0（官方標示免費） |
| 3 轉 3D | Magnific MCP，Tripo P1（低面數） | 步驟 2 挑 1 張 | 約 775 |
| 4 轉 3D 第 2 次（第 1 次不合格才做） | 同上 | 調整後的設定圖 | 約 775 |
| 5 整理 | Blender MCP＋`tools/blender/finish_lolo.py` | — | 0 |

**點數合計：約 800～1,650，上限 2,000。**
- 每一步生成前先用 `simulate_cost` 估價，記在下面的「點數紀錄」。
- 「已花的點數＋下一步的估價」會超過 2,000，就停下來問使用者。
- 第 1 次轉 3D 前，先確認 Tripo 的輸出也適用 Magnific 的商用條款，結果記進 `assets/LEDGER.md`。

### 提示詞（步驟 1）
不寫藝術家、公司、作品名稱或真人；圖上不要有文字。英文寫，圖片模型比較聽得懂。

```
Character design sheet, 2x2 grid of four slight variations of the same character.
A cute chubby elderly green sea turtle grandpa, soft vinyl toy style, rounded simple shapes,
big round head raised up, small round wooden-frame glasses, thick white eyebrows, short white beard,
gentle closed-mouth smile, four sea turtle flippers (not legs or feet), resting on all fours,
large smooth domed shell in deep green divided into a 3 by 3 grid of rounded plates,
light green skin, flat pastel colors, warm soft lighting,
three-quarter front view, full body visible and centered in each cell, plain white background.
```

不要的東西（模型有「負面提示詞」欄位就放這裡，沒有就接在提示詞後面寫 "Avoid: …"）：

```
text, letters, cane, walking stick, robe, hat, sunglasses, surfboard, teeth, realistic skin texture,
wrinkles, scary eyes, land tortoise legs, standing upright on two legs
```

### 挑圖標準（步驟 2 之後）
1. 一眼看得出是**海龜**，前肢是鰭。
2. 四腳著地、身體完整沒有被切掉、背景乾淨（轉 3D 成功率比較高）。
3. 殼面乾淨，沒有亂畫的點點或花紋。
4. 臉溫和、可愛，不恐怖，也不像別的卡通角色。
5. 四張都不合格：調整提示詞再生成一次（還是 2×2 一張），最多兩輪。

## 5. 驗收
照 `docs/ART.md` 第 12 節的清單逐項勾選，結果寫在這裡。

## 6. 點數紀錄

| 日期 | 步驟 | 估價 | 實際 | 累計 |
|---|---|---|---|---|
| | | | | |

## 7. 來源紀錄
驗收後在 `assets/LEDGER.md` 記一行：檔案、類型、引擎、提示詞、日期、實際點數、授權條款、人工修改了什麼。
