# 素材來源紀錄

> 每個進遊戲的素材一行（ART 第 11 節第 7 點）。AI 原始輸出放 `assets/source/`（不進 Git），這裡記生成編號和雜湊，需要時可以從 Magnific 重新下載。

## 授權查證

| 日期 | 對象 | 結果 | 依據 |
|---|---|---|---|
| 2026-10-23 | Magnific AI 產品的輸出（含 MCP 轉 3D，Tripo P1） | PASS：付費訂閱者擁有輸出的全部權利，可商用 | Magnific「AI Products Terms」2026 年 6 月版第 7 節（訂閱有效時生成的 Output 全部權利讓與訂閱者）；第 2 節 Output 包含「any other graphic resources」；第 13 節的工具特別條款只有音樂（ElevenLabs、Lyria），沒有 3D／Tripo。注意第 3 節：第三方模型提供者的條款也一併適用，Tripo 本身的條款沒有另外讀到（UNKNOWN，風險低） |

## 素材

| 檔案 | 類型 | 引擎 | 提示詞 | 日期 | 實際點數 | 授權 | 人工修改 |
|---|---|---|---|---|---|---|---|
| `game/assets/chars/lolo.glb`（待使用者確認外觀） | 角色 3D（領角鴞洛洛） | 設定圖 Nano Banana Pro → 3D 玩具風重繪（同模型，參考圖）→ Tripo P1（Magnific 生成編號：重繪 vQ4LKz7a47、3D gOpA3XPSXO） | `specs/002-lolo-character/assets/lolo.md` 第 4 節 | 2026-10-23 | 1,335（含試錯；轉 3D 1,035） | Magnific 付費方案，見上 | `tools/blender/finish_lolo.py`：轉向縮放、減面 4,956→3,600、貼圖換成 10 色色票的頂點色、AI 畫的眼睛塗掉改成獨立的眼睛零件（瞳孔、高光重新設計）、新增眉毛、臉頰、鳥嘴拆成獨立零件；第 2 版：零碎色塊清掉、頂點色柔和邊界、翅膀重新上色並壓出分界、AI 斑點換成自繪圓斑、新增洛書井字木牌（木牌、九個小圓、45 個金色點點，全部自己設計）；第 3 版：重建網格並磨平、借光滑法線、顏色重新分區後烘成 512 貼圖、鳥嘴改成自己做的水滴形 |
