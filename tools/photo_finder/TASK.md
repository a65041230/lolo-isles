# 練習：用 Wikimedia Commons API 找可以商用的動物照片（D35）

> 這是你親手寫的 Python 練習（全域帶學方式：Python、API、資料處理由你寫，Claude 只給提示、審查、解釋錯誤）。
> 做完它就是作品集裡的一段：「用 API 自動蒐集有授權的素材，產生候選清單和出處表」。

## 要做出什麼
寫 `tools/photo_finder/find_photos.py`：
- **輸入**：`species.csv`（已經準備好第一批 9 種：中文名、學名、搜尋關鍵字）。學名寫進遊戲前要對照臺灣物種名錄（TaiCOL）再確認一次。
- **輸出 1**：`candidates.csv`，每種動物最多 5 張候選照片，欄位：中文名、檔名、授權、作者、縮圖網址、原始頁面網址。
- **輸出 2**：`credits.md`，人看得懂的出處表（之後放進家長專區的「照片出處」）。
- **規則**：只留可以商用的授權（`CC0`、`CC BY …`、`CC BY-SA …`、`Public domain`）；其他的一律丟掉。

## 驗收條件（做到這些就算完成）
| 編號 | 條件 | 怎麼確認 |
|---|---|---|
| AC-1 | 9 種動物都有跑到；沒找到照片的會在畫面上印出來，不會讓程式當掉 | 看執行結果 |
| AC-2 | `candidates.csv` 裡沒有任何「不能商用」的授權 | 用 Excel 打開檢查授權欄 |
| AC-3 | 作者欄位是乾淨的文字，不是一串 HTML | 打開檢查 |
| AC-4 | 請求有帶 User-Agent，而且每次請求之間停 1 秒 | 看程式碼 |
| AC-5 | 中文在 CSV 用 Excel 打開不會變亂碼 | Excel 打開 |

## 分成五步，一步一步做（每步做完可以先執行看看）
1. **讀 CSV**：用 `csv` 模組讀 `species.csv`，先把每一列印出來。
2. **打一次 API**：先只查一種動物，把回傳的 JSON 存成檔案，打開看看長什麼樣子。
3. **取出需要的欄位**：從 JSON 裡找到檔名、授權、作者、縮圖網址。
4. **篩選授權**：寫一個函式判斷授權能不能商用。
5. **跑全部、寫檔**：9 種都跑，寫出兩個檔案。

## 提示（卡住再看）
<details>
<summary>提示 1：API 網址長這樣（已實際測試過可以用）</summary>

```
https://commons.wikimedia.org/w/api.php
  ?action=query&format=json
  &generator=search&gsrsearch=<搜尋關鍵字>&gsrnamespace=6&gsrlimit=10
  &prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800
  &iiextmetadatafilter=LicenseShortName|Artist|LicenseUrl
```
- `gsrnamespace=6` 代表只搜「檔案」（圖片）。
- 參數建議用字典交給 `requests.get(url, params=..., headers=...)`，不要自己拼字串（中文、空白會出問題）。
</details>

<details>
<summary>提示 2：資料在 JSON 的哪裡</summary>

- 每張圖在 `data["query"]["pages"]` 底下（是字典，不是清單，用 `.values()` 一張一張拿）。
- 檔名：`page["title"]`。
- 縮圖網址：`page["imageinfo"][0]["thumburl"]`；原始頁面：`page["imageinfo"][0]["descriptionurl"]`。
- 授權：`page["imageinfo"][0]["extmetadata"]["LicenseShortName"]["value"]`。
- 作者：`...["extmetadata"]["Artist"]["value"]`。**注意：這裡常常是一串 HTML**（例如 `<a href=...>名字</a>`），要把標籤清掉。
- 有些欄位可能不存在，用 `.get()` 比較不會當掉。
- 如果搜不到東西，回傳的 JSON 裡不會有 `"query"`。
</details>

<details>
<summary>提示 3：Wikimedia 的規定</summary>

- 一定要帶 User-Agent，例如 `{"User-Agent": "lolo-isles-photo-finder/0.1 (你的信箱)"}`，不然可能被擋。
- 每次請求之間 `time.sleep(1)`，對人家伺服器客氣一點。
</details>

<details>
<summary>提示 4：Excel 打開中文亂碼</summary>

寫 CSV 時用 `encoding="utf-8-sig"`。終端機印中文亂碼的話，執行前設 `PYTHONIOENCODING=utf-8`。
</details>

## 做完之後
- 執行 `python tools/photo_finder/find_photos.py`，把結果貼給 Claude 審查。
- 你從候選照片裡挑每種最好的 1～3 張；Claude 幫你對照 TaiCOL 檢查物種有沒有認錯（例如台灣藍鵲和紅嘴藍鵲）。
- 挑好的照片才記進 `assets/LEDGER.md`。
