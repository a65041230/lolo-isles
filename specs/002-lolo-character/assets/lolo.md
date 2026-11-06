# 素材規格：洛洛（3D 角色）

> 所屬功能：specs/002-lolo-character
> 類型：角色 3D
> 狀態：**2026-10-23 使用者改方向：洛洛不用烏龜，改成年輕、可愛的領角鴞**（「孩子才會有興趣」）。使用者挑了左下（不戴眼鏡），已重繪成 3D 玩具風並用 Tripo P1 轉好 3D，**第 3.1 版使用者 2026-11-07 定案**（A＋井字木牌＋表面圓滑化＋烘焙 AO、不用 ACES、軟膠微光，`game/assets/chars/lolo.glb`）；第 2 節「外型」和上面的烏龜提示詞是舊方向，挑好圖後改寫。使用者 2026-10-22 同意用 Magnific MCP 試做，**上限 2,000 點**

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
| 3 轉 3D | Magnific MCP，Tripo P1（低面數） | 步驟 2 挑 1 張 | ~~約 775~~ **1,035**（2026-10-23 `simulate_cost`，貼圖選「無」也一樣） |
| 4 轉 3D 第 2 次（第 1 次不合格才做） | 同上 | 調整後的設定圖 | 1,035（**會超過 2,000 上限，要先問使用者**） |
| 5 整理 | Blender MCP＋`tools/blender/finish_lolo.py` | — | 0 |

**點數合計：約 800～1,650，上限 2,000。**（2026-10-23 更正：Tripo P1 實際估價 1,035，設定圖 2 輪 150＋轉 3D 1 次 1,035＝1,185；第 2 次轉 3D 會到 2,220，超過上限）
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

### 第 2 輪提示詞（2026-10-23，第 1 輪四張都沒過標準 1）
第 1 輪的四肢都是圓短腿（像陸龜）、右上那張有兩顆頭。第 2 輪加強鰭和殼形，用一樣的模型和設定：

```
Character design sheet, 2x2 grid of four slight variations of the same character. Each cell shows exactly one character with exactly one head.
A cute chubby elderly green SEA turtle grandpa (marine turtle, not a land tortoise), soft vinyl toy style, rounded simple shapes,
big round head raised up and looking forward, small round wooden-frame glasses, thick white eyebrows, short white beard,
gentle closed-mouth smile.
Limbs: two long, wide, flat paddle-shaped front flippers spread out to the sides and resting flat on the ground like a sea turtle on a beach, with gently tapered rounded tips; two small flat rear flippers. No legs, no feet, no toes.
Shell: large, smooth, gently domed teardrop-shaped sea turtle shell in deep green, lower and more streamlined than a tortoise shell, with a few large softly rounded plates, no dots.
Light green skin, flat pastel colors, warm soft lighting,
three-quarter front view, full body visible and centered in each cell with empty margin around it, plain white background.
Avoid: text, letters, cane, walking stick, robe, hat, sunglasses, surfboard, teeth, realistic skin texture, wrinkles, scary eyes, tortoise legs, elephant-like legs, toes, claws, two heads, standing upright on two legs.
```

### 生成結果（原始檔在 `assets/source/lolo/`，不進 Git）
模型：Google Nano Banana Pro（`imagen-nano-banana-2`）、1K、1:1。

| 檔案 | 輪 | 位置 | 評估 | SHA-256（前 12 碼） |
|---|---|---|---|---|
| `sheet-2x2.png` | 1 | 整張 | — | 68baad53491f |
| `sheet-a.jpg` | 1 | 左上 | ✗ 四肢是圓短腿，像陸龜（標準 1） | 9ccd77654661 |
| `sheet-b.jpg` | 1 | 右上 | ✗ 兩顆頭；四肢同上 | ee147f1fee1d |
| `sheet-c.jpg` | 1 | 左下 | ✗ 四肢同上 | 07da7882284a |
| `sheet-d.jpg` | 1 | 右下 | ✗ 四肢同上 | dba7dc00294a |
| `sheet2-2x2.png` | 2 | 整張 | — | e713ef2f0aa1 |
| `sheet2-a.jpg` | 2 | 左上 | ✓ 標準 1～4 都過；四片鰭平貼地面，最好轉 3D（**推薦**） | c3b747578080 |
| `sheet2-b.jpg` | 2 | 右上 | ✓ 都過；顏色偏薄荷、比較淡（顏色之後會換成色票，影響不大） | eb8bb3e011d0 |
| `sheet2-c.jpg` | 2 | 左下 | △ 都過，但左前鰭尖端翹起，轉 3D 容易變形 | 527c9022b556 |
| `sheet2-d.jpg` | 2 | 右下 | ✗ 沒有鬍子（標準：白鬍子） | 59c465b0a439 |

共同的小問題：殼看起來約佔身體五成（規格是六成），頭比較大。可以在 Blender 整理時把殼放大一點，不用重生。

### 第 3 輪：領角鴞（2026-10-23，方向變更後）
洛書九宮格不畫在設定圖上（之後在 Blender 放成胸前的九宮小徽章，正面看得到，暫定）。上排戴小圓木框眼鏡、下排不戴，讓使用者比較。

```
Character design sheet, 2x2 grid of four slight variations of the same character. Each cell shows exactly one character.
A cute young collared scops owl chick, a friendly little kid character for a children's game, soft vinyl toy style, very round chubby egg-shaped body, big round head about as large as the body,
two short rounded ear tufts on top of the head, a soft pale cream collar ring around the neck, warm grey-brown feathers with a few large simple darker patches (no fine feather texture),
large round shiny dark amber-brown eyes with big white highlights, small rounded beak, gentle happy closed-beak smile, little rosy cheeks,
short wings folded at the sides, two small chunky feet standing on the ground, plain smooth light cream chest with no pattern.
Top row: wearing small round wooden-frame glasses. Bottom row: no glasses.
Flat pastel colors, warm soft lighting, three-quarter front view, full body visible and centered in each cell with empty margin around it, plain white background.
Avoid: text, letters, badge, logo, hat, clothes, scary eyes, angry eyebrows, sharp talons, realistic feathers, elderly look, beard, wrinkles, two heads.
```

| 檔案 | 位置 | 評估 | SHA-256（前 12 碼） |
|---|---|---|---|
| `owl1-2x2.png` | 整張 | 出來是 2D 平面卡通（有描邊），不是要求的軟膠玩具 3D 風格 | 06d6304698fe |
| `owl1-a.jpg` | 左上 | ✓ 戴眼鏡；胸前乾淨，適合放九宮徽章 | 08eba22c6166 |
| `owl1-b.jpg` | 右上 | △ 戴眼鏡；胸前有斑點，會和徽章打架 | 59d9a17ae7e5 |
| `owl1-c.jpg` | 左下 | ✓ 不戴眼鏡；胸前乾淨 | d15291834a2b |
| `owl1-d.jpg` | 右下 | △ 不戴眼鏡；胸前有斑點 | 1e257e07c4d6 |

使用者 2026-10-23 選 **左下（`owl1-c.jpg`，不戴眼鏡）**。

### 第 4 步前：重繪成 3D 玩具風（2026-10-23）
第 3 輪是 2D 平面卡通，Tripo 只轉得起 1 次（上限內），所以先用同模型、以 `owl1-c.jpg` 當參考圖重繪成立體的軟膠玩具風，轉 3D 比較不會猜錯深度：

```
Turn this exact owl character from the reference image into a 3D rendered soft vinyl toy figure. Keep the same design, proportions, colors and pose: round chubby egg-shaped body, big round head, two short rounded ear tufts, pale cream face disc and cream collar ring, cream belly, grey-brown wings with a few large darker patches, big shiny amber-brown eyes, small rounded beak, rosy cheeks, two small chunky orange feet, no glasses.
Smooth matte surfaces with soft shading, no outlines, no line art. Single character, full body, centered, three-quarter front view, standing on the ground, plain pure white background, soft even studio lighting, no shadow on the background.
Avoid: text, letters, badge, glasses, hat, clothes, realistic feathers, fur texture, outlines, 2D flat illustration, frame, border.
```

結果 `owl-3d-ref.png`（SHA-256 前 12 碼 ebf53505cf71）：和左下的設計一致，全身完整、白底。

### 轉 3D 結果（Tripo P1，faceLimit 5,000，貼圖 standard）
| 項目 | 數值 | 規格 | 判定 |
|---|---|---|---|
| 檔案 | `owl-tripo-p1.glb`（SHA-256 前 12 碼 28b4dea445fb） | — | — |
| 三角面 | 4,956 | 總數 ≤ 5,000（身體 ≤ 3,800） | 總數 PASS；身體要在 Blender 減到 ≤ 3,800 |
| 檔案大小 | 714 KB（其中貼圖 JPEG 528 KB） | ≤ 300 KB | FAIL（預期中：Blender 把貼圖換成頂點色後刪掉貼圖） |
| 網格／材質 | 1 個網格、1 個材質、1 張貼圖 | 一個材質＋頂點色 | 待 Blender |
| 尺寸 | 寬 0.98 × 高 1.00 × 深 0.85（glTF 單位，原點在中心） | 高 1.0、原點在腳底 | 待 Blender |
| 外觀（Tripo 預覽圖 `owl-tripo-p1-thumb.png`） | 和參考圖一致：耳羽、臉盤、領圈、翅膀斑點、腳都在 | — | PASS（肉眼，只看正面） |

### 挑圖標準（步驟 2 之後）
1. 一眼看得出是**海龜**，前肢是鰭。
2. 四腳著地、身體完整沒有被切掉、背景乾淨（轉 3D 成功率比較高）。
3. 殼面乾淨，沒有亂畫的點點或花紋。
4. 臉溫和、可愛，不恐怖，也不像別的卡通角色。
5. 四張都不合格：調整提示詞再生成一次（還是 2×2 一張），最多兩輪。

## 5. 驗收
照 `docs/ART.md` 第 12 節的清單逐項勾選，結果寫在這裡。

整理腳本：`tools/blender/finish_lolo.py`（背景模式重跑：`blender -b --factory-startup -P tools/blender/finish_lolo.py -- --preview`）。

### 第 3.1 版：烘焙陰影（AO）＋ ACES 色調實驗（2026-10-23）
起因：反向分析「雨夜 7-Eleven」WebGL 作品後，挑兩個最划算的技巧試在洛洛身上。

| 技巧 | 做法 | 結果 | 決定 |
|---|---|---|---|
| 環境遮蔽（AO） | Blender 先烘好（範圍 0.2、128 樣本、柔化兩次），以強度 0.6 疊進身體貼圖；零件（木牌、鳥嘴、眼睛）的遮蔽也算進去 | 領圈下、翅膀邊、木牌周圍多了柔和陰影，立體感明顯變好；遊戲裡 0 效能成本（網頁作品是每一幀即時算 SSAO） | **採用**（已在 glb 裡） |
| ACES 色調 | 照 three.js r128 `ACESFilmicToneMapping` 的公式套在線性算圖上；天空不套（遊戲的背景色不經過色調） | 米色地面、白肚子變灰，琥珀色眼睛變淡；曝光 0.8＋飽和度 1.15 也救不回來 | **不採用**（等使用者確認）：ACES 是為暗、高對比的畫面設計的，和明亮粉彩的玩具風格衝突 |

- 貼圖有 AO 漸層後，PNG 讓 glb 變成 377.6 KB（超過 300 KB）→ 匯出改用 JPEG（品質 88，貼圖 29.4 KB）。
- 輸出 `game/assets/chars/lolo.glb`：204.5 KB、4,650 面、2 個材質、1 張 JPEG 貼圖（SHA-256 前 12 碼 04a63eefbea7）。
- 對比圖：`assets/source/lolo/compare-front.png`、`compare-three_quarter.png`（原本｜加 AO｜加 AO＋ACES｜加 AO＋ACES 微調）。

### 第 3 版（2026-10-23，使用者：「外表很不圓滑，有辦法做得很有質感嗎」）
原因：Tripo 給的網格只有 4,956 面、三角形大小不一、表面有小凹凸；顏色又是一個三角形一種顏色，減面後色塊邊界跟著大三角形走。

| 做法 | 結果 |
|---|---|
| 體素重建成 61,192 面的密網格，用「簡單平均」磨平 30 次；耳羽、腳、尾巴用權重保護 | 形狀變成圓潤的軟膠玩具，細節還在（試過拉普拉斯磨平：會出現細碎皺紋，不用） |
| 從密網格減面到 3,450 面，再把密網格的光滑法線借給它 | 面數不變，光影平順 |
| 顏色在密網格上分好：清零碎色塊、肚子中央固定米白、邊界磨平（15＋8 次） | 色塊輪廓變成順的曲線 |
| 烘成一張 512 貼圖：每次烘 3 種顏色的比例、每個像素取最多的顏色，交界一個像素做抗鋸齒 | 邊界乾淨、而且一定是色票裡的顏色（ART 第 4 節允許一張 512 貼圖） |
| 翅膀：深一階的顏色＋只在翅膀和羽毛交界畫描邊＋圓斑點，全部畫在貼圖裡 | 不再需要貼片，也不會穿模 |
| 鳥嘴改成自己做的水滴形零件（288 面） | 原本從身體剪下來，邊緣是鋸齒 |
| 臉上殘留的 AI 琥珀色清掉（58 個密網格面） | 右眼下方的橘色小塊不見了 |
| 材質粗糙度 0.55（軟膠微光）；另出霧面 1.0 的預覽比較 | **偏離 ART 第 3 節「不反光」，等使用者確認**；差別在遊戲光線下不大 |

踩到的坑：烘焙用的頂點屬性不能叫 `P`（Cycles 內部的「位置」也叫 P，烘出來全黑，換節點還會讓 Blender 當掉）。

輸出 `game/assets/chars/lolo.glb`（SHA-256 前 12 碼 d7c63eb52efb）；預覽 `assets/source/lolo/preview-*.png`（含 `*-matte.png` 霧面比較）、烘焙貼圖 `assets/source/lolo/lolo-body-baked.png`。

| 項目 | 結果 | 依據 |
|---|---|---|
| 面數 | PASS | 合計 4,650（≤ 5,000）；身體 3,450（≤ 3,800） |
| 檔案大小 | PASS | 224.4 KB（≤ 300 KB），其中貼圖 PNG 50 KB |
| 材質、貼圖 | PASS | 2 個材質（身體用貼圖、零件用頂點色），1 張 512 貼圖（ART 第 4 節上限內） |
| 原點、方向、高度 | PASS | 高 1.0；鳥嘴在 +Z、左眼在 +X |
| 節點命名、洛書排列 | PASS | 25 個零件節點同第 2 版；左上 4、右上 2、下中 1、上中 9（獨立 Python 讀 glb） |
| 外觀 | NOT TESTED | 等使用者看第 3 版 |

### 第 2 版（2026-10-23，使用者看第 1 版後要求調整）
使用者回饋：「不規則的淡藍色點點、有點破碎感、不可愛、翅膀跟身體融在一起」。用 `prototype` skill 做三種做法的樣品比較（A 修 AI 模型／B 程式建模蛋形／C Q 版圓球＋項鍊牌，0 點；樣品程式保存在分支 `prototype/lolo-look`，不合併）。**使用者選 A**；胸前的洛書牌照 Claude 的產品建議「保留，改成好認的井字木牌」。

這版改了什麼：
| 問題 | 改法 |
|---|---|
| 點點不規則、淡藍 | 洛書改成肚子上的**井字木牌**（`acc_loshu`）：深色木條分成九格；每格平常是一個米白小圓（`loshu_slot_n`），點亮時換成金色點數（`loshu_cell_n`，平常隱藏）。牌子是平的，點點排得整齊 |
| 破碎感 | 身體改用頂點色（色塊邊界柔和，不是鋸齒）；清掉少於 20 個面的零碎色塊（186＋214 個面）；AI 畫的模糊斑點蓋掉 |
| 翅膀融在身體裡 | 翅膀換深一階的顏色（`#8c7a6d`）、和身體交界壓一道 0.006 的淺溝並塗深色、每邊加 3 個乾淨的圓斑點 |
| 眼睛有身體穿出來 | 眼睛貼片做好後，把底下的身體往內壓 0.014（AI 模型原本的眼睛是凸起的） |
| 試過但不用 | 拉普拉斯磨平表面：耳羽變尖刺、腳變薄片 |

輸出 `game/assets/chars/lolo.glb`（SHA-256 前 12 碼 e929d23c91f9）；預覽圖（遊戲的暖色光）`assets/source/lolo/preview-{front,three_quarter,side,back,badge-unlit,badge-lit,lit-three_quarter}.png`。

| 項目 | 結果 | 依據 |
|---|---|---|
| 和參考圖並排看，風格一致 | NOT TESTED（等使用者看第 2 版） | — |
| 只用色票裡的顏色 | PASS（草案色票） | 15 個顏色都在腳本的 `PALETTE`；還沒寫進 ART 第 2 節 |
| 面數 | PASS | 合計 4,506（≤ 5,000）；身體 3,497（≤ 3,800）；木牌 156、小圓 108、金色點點 360 |
| 檔案大小、貼圖 | PASS | 151.1 KB（≤ 300 KB）；0 張貼圖、1 個材質＋頂點色（獨立 Python 讀 glb） |
| 原點、方向、高度 | PASS | 高 1.0（z −0.001～1.001）；原點在兩腳中間；鳥嘴在 +Z 那側、洛洛的左眼在 +X |
| 節點命名 | PASS（有 3 項要寫進 ART） | 25 個零件節點＋根節點 `lolo` 全對（之前寫 24 是算錯）：`body`、`face_eye_L/R`、`face_brow_L/R`、`face_mouth`、`acc_loshu`、`loshu_slot_1～9`、`loshu_cell_1～9`，根節點 `lolo` |
| 洛書排列 | PASS | glb 裡從正面看：左上 4（x −0.074）、右上 2（x +0.076）、下中 1；預覽圖點亮 1、5、9（對角線 15） |
| 剪影測試 | NOT TESTED | 夥伴都還沒做 |
| 沒有文字、不像其他作品 | PASS（肉眼） | 灰褐色、不是綠色（避開 Duolingo） |
| 動物辨識特徵 | PASS（肉眼） | 耳羽、淺色領圈、灰褐羽毛 |
| LEDGER 有紀錄 | PASS | `assets/LEDGER.md` |
| 遊戲畫面實際看過、手機效能 | NOT TESTED | 角色模組還沒做；主畫面約佔 1/8 寬時，九格裡的點點會看不清楚，要靠「整格發光」和特寫畫面 |

### 第 1 版（2026-10-23，已被第 2 版取代）
點點直接貼在肚子上（霧灰藍）、身體每個三角形一種顏色、翅膀沒有分開。過程發現並修好：AI 模型在貼圖接縫處是斷開的（4,023 條開口邊，焊接後剩 40）；貼圖帶陰影，頭頂陰影會被當成斑點；第一次在開著的 Blender 裡跑時，匯出把使用者場景的預設方塊帶進去，之後 Blender 當掉一次，改用背景模式執行。

**沒做的**：`head` 頭部獨立節點（頭身一體，切開會在領圈露縫；點頭、歪頭先用整隻一起動）。鳥嘴只有一種形狀，表情靠眼睛和眉毛。

## 6. 點數紀錄

| 日期 | 步驟 | 估價 | 實際 | 累計 |
|---|---|---|---|---|
| 2026-10-23 | 1 設定圖第 1 輪（Nano Banana Pro、1K、2×2） | 75 | 75 | 75 |
| 2026-10-23 | 2 切圖（第 1 輪） | 0 | 0 | 75 |
| 2026-10-23 | 1 設定圖第 2 輪（調整提示詞，同設定） | 75 | 75 | 150 |
| 2026-10-23 | 2 切圖（第 2 輪） | 0 | 0 | 150 |

| 2026-10-23 | 1 設定圖第 3 輪：領角鴞（同設定） | 75 | 75 | 225 |
| 2026-10-23 | 2 切圖（第 3 輪） | 0 | 0 | 225 |
| 2026-10-23 | 重繪成 3D 玩具風（同模型、參考圖） | 75 | 75 | 300 |
| 2026-10-23 | 3 轉 3D（Tripo P1） | 1,035 | 1,035 | 1,335 |

帳戶餘額核對：生成前 159,718 → 第 2 輪後 159,568（少 150）→ 轉 3D 後 158,383（共少 1,335），和紀錄一致。剩 665 點額度（上限 2,000）。

## 7. 來源紀錄
驗收後在 `assets/LEDGER.md` 記一行：檔案、類型、引擎、提示詞、日期、實際點數、授權條款、人工修改了什麼。
