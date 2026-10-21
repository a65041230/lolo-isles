#!/usr/bin/env python3
"""組合原始碼，再轉成可包裝成原生 App 的 app/www/index.html。

第一步「組合」：照 game/src/manifest.txt 的順序，把 style.css 放進 index.html 的
/*@STYLE*/、其餘 .js 串起來放進 /*@SCRIPT*/，寫出 game/lolo-isles.html
（給 Artifact 用的片段；這是建置結果，不進 Git）。

第二步「離線化」：把原本從 cdnjs／jsdelivr／Google Fonts 載入的 three.js、OrbitControls.js、字型
全部下載下來放進 app/www/vendor/，並把 index.html 裡的網址改成本機相對路徑。
這樣包成原生 App 之後，孩子的裝置不會對外連線到任何第三方伺服器。

用法：
    python tools/build_app.py                  # 組合＋離線化
    python tools/build_app.py --assemble-only  # 只組合（改完原始碼、要預覽或檢查時）

執行後請用任何靜態伺服器打開 app/www/index.html，在瀏覽器的「網路」分頁確認
沒有任何外部網址的請求（預覽方式見 README.md）。
"""
import hashlib
import json
import re
import shutil
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "game" / "src"
SRC_HTML = ROOT / "game" / "lolo-isles.html"
APP_WWW = ROOT / "app" / "www"
VOICE_SRC = ROOT / "game" / "voice"     # 預錄配音（從 1.0 搬來；新的配音流程見 specs/006）
VENDOR = APP_WWW / "vendor"

CHROME_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)

# 與 lolo-isles.html 目前實際載入的網址、版本一致（見該檔案 <head> 與結尾 <script> 標籤）。
THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"
ORBIT_URL = "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"
FONTS_CSS_URL = (
    "https://fonts.googleapis.com/css2?"
    "family=Fredoka:wght@500;700&display=swap"
)
# Noto Sans TC 整套切成 100 多塊、總共約 8MB；遊戲實際只用到不到 900 個字。
# 改用 Google Fonts 的 text= 參數，只下載程式裡出現過的字（每批 400 字，網址太長 Google 會忽略 text=）。
# 家長輸入的暱稱如果用到沒收錄的字，瀏覽器會自動改用系統字型顯示那個字。
NOTO_CSS_URL = "https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@{w}&display=swap&text={text}"
NOTO_WEIGHTS = (500, 700)
NOTO_CHUNK = 400


def fetch(url: str, user_agent: str = CHROME_UA) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": user_agent})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read()


def fetch_font(url: str, user_agent: str = CHROME_UA) -> bytes:
    # Google Fonts 對 CJK 字型（例如 Noto Sans TC）有時會用 /l/font?kit=... 這種
    # 動態服務網址，URL 路徑不會以 .woff2 結尾，但實際回傳的還是 woff2 字型資料。
    # 不能只看 URL 字串切副檔名，改成看伺服器真的回傳的 Content-Type 比較準。
    req = urllib.request.Request(url, headers={"User-Agent": user_agent})
    with urllib.request.urlopen(req, timeout=30) as resp:
        content_type = resp.headers.get("Content-Type", "")
        if "font/woff2" not in content_type and "font-woff2" not in content_type:
            raise RuntimeError(f"預期是 woff2 字型，但伺服器回傳 Content-Type「{content_type}」：{url}")
        return resp.read()


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def build_three(manifest: list) -> None:
    three_dir = VENDOR / "three"
    three_dir.mkdir(parents=True, exist_ok=True)

    three_js = fetch(THREE_URL)
    (three_dir / "three.min.js").write_bytes(three_js)
    manifest.append({
        "file": "vendor/three/three.min.js",
        "source": THREE_URL,
        "version": "r128",
        "license": "MIT (three.js)",
        "sha256": sha256_hex(three_js),
    })

    orbit_js = fetch(ORBIT_URL)
    (three_dir / "OrbitControls.js").write_bytes(orbit_js)
    manifest.append({
        "file": "vendor/three/OrbitControls.js",
        "source": ORBIT_URL,
        "version": "0.128.0 (r128 examples)",
        "license": "MIT (three.js examples)",
        "sha256": sha256_hex(orbit_js),
    })
    print(f"three.js 下載完成：{len(three_js)} bytes、OrbitControls.js：{len(orbit_js)} bytes")


def build_fonts(manifest: list) -> None:
    fonts_dir = VENDOR / "fonts"
    files_dir = fonts_dir / "files"
    shutil.rmtree(fonts_dir, ignore_errors=True)   # 清掉上一次建置留下、這次用不到的字型檔
    files_dir.mkdir(parents=True, exist_ok=True)

    css_text = fetch(FONTS_CSS_URL).decode("utf-8")

    url_pattern = re.compile(r"url\((https://fonts\.gstatic\.com/[^)]+)\)")
    font_urls = sorted(set(url_pattern.findall(css_text)))
    print(f"Google Fonts CSS 裡找到 {len(font_urls)} 個字型檔案網址，開始下載…")

    url_to_local = {}
    for i, font_url in enumerate(font_urls, 1):
        data = fetch_font(font_url)
        local_name = f"{sha256_hex(font_url.encode())[:16]}.woff2"
        (files_dir / local_name).write_bytes(data)
        url_to_local[font_url] = f"files/{local_name}"
        manifest.append({
            "file": f"vendor/fonts/files/{local_name}",
            "source": font_url,
            "version": "Google Fonts CSS2 API snapshot（見下方 CSS 來源網址）",
            "license": "SIL Open Font License 1.1（Fredoka、Noto Sans TC 均為 OFL 授權字型）",
            "sha256": sha256_hex(data),
        })
        if i % 20 == 0 or i == len(font_urls):
            print(f"  已下載 {i}/{len(font_urls)}")

    def replace_url(m: re.Match) -> str:
        return f"url({url_to_local[m.group(1)]})"

    local_css = url_pattern.sub(replace_url, css_text) + build_noto_subset(files_dir, manifest)
    (fonts_dir / "fonts.css").write_text(local_css, encoding="utf-8")
    manifest.append({
        "file": "vendor/fonts/fonts.css",
        "source": FONTS_CSS_URL,
        "version": "Google Fonts CSS2 API snapshot（下載當天的版本，Google 之後可能更新字型版本）",
        "license": "CSS 本身是版面用途，字型授權見各 woff2 項目",
        "sha256": sha256_hex(local_css.encode("utf-8")),
    })
    print(f"字型 CSS 已改寫成本機路徑：{fonts_dir / 'fonts.css'}")


def used_chars() -> str:
    """lolo-isles.html 裡出現過、Noto Sans TC 有收錄的字（ASCII、標點、全形符號、中文）。"""
    html = SRC_HTML.read_text(encoding="utf-8")

    def keep(c: str) -> bool:
        o = ord(c)
        return (0x20 <= o <= 0x7E or 0xA0 <= o <= 0xFF or 0x2000 <= o <= 0x206F
                or 0x2E80 <= o <= 0x303F or 0x4E00 <= o <= 0x9FFF or 0xFF00 <= o <= 0xFFEF)

    return "".join(sorted({c for c in html if keep(c)}))


def build_noto_subset(files_dir: Path, manifest: list) -> str:
    text = used_chars()
    chunks = [text[i:i + NOTO_CHUNK] for i in range(0, len(text), NOTO_CHUNK)]
    css, total = [], 0
    for w in NOTO_WEIGHTS:
        for chunk in chunks:
            url = NOTO_CSS_URL.format(w=w, text=urllib.parse.quote(chunk))
            font_urls = re.findall(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", fetch(url).decode("utf-8"))
            if len(font_urls) != 1:
                raise RuntimeError(f"Noto Sans TC 子集應該只回 1 個字型檔，實際 {len(font_urls)} 個（text= 可能被忽略）")
            data = fetch_font(font_urls[0])
            name = f"noto-{w}-{sha256_hex(chunk.encode())[:12]}.woff2"
            (files_dir / name).write_bytes(data)
            total += len(data)
            # 同一個字型名稱有好幾個檔案，要用 unicode-range 告訴瀏覽器每個檔案負責哪些字
            ranges = ",".join(f"U+{ord(c):04X}" for c in chunk)
            css.append(f"@font-face {{\n  font-family: 'Noto Sans TC';\n  font-style: normal;\n  font-weight: {w};\n"
                       f"  font-display: swap;\n  src: url(files/{name}) format('woff2');\n  unicode-range: {ranges};\n}}\n")
            manifest.append({
                "file": f"vendor/fonts/files/{name}",
                "source": font_urls[0],
                "version": f"Google Fonts 子集（text= 參數，{len(chunk)} 字）",
                "license": "SIL Open Font License 1.1（Noto Sans TC）",
                "sha256": sha256_hex(data),
            })
    print(f"Noto Sans TC 子集：{len(text)} 字 × {len(NOTO_WEIGHTS)} 種字重，{len(css)} 個檔案共 {total // 1024} KB")
    return "\n" + "".join(css)


def wrap_as_standalone_document(html: str) -> str:
    """lolo-isles.html 是給 Artifact 平台包裝用的「無頭片段」（沒有 <!DOCTYPE>、<html>、
    <meta charset>，由 Artifact 平台發布時自動補上文件骨架、charset、viewport）。
    原生 App（Capacitor webview）沒有這層平台幫忙包裝，所以這裡要自己補成一份完整、
    獨立可開啟的 HTML 文件，避免瀏覽器用錯編碼猜測（造成中文亂碼）。
    """
    marker = "</style>"
    idx = html.index(marker) + len(marker)
    head_extra, body_part = html[:idx], html[idx:]
    return (
        "<!DOCTYPE html>\n"
        '<html lang="zh-Hant-TW">\n'
        "<head>\n"
        '<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        f"{head_extra}\n"
        "</head>\n"
        "<body>\n"
        f"{body_part}\n"
        "</body>\n"
        "</html>\n"
    )


def build_html() -> None:
    html = SRC_HTML.read_text(encoding="utf-8")

    # 拿掉對 Google Fonts 伺服器的 preconnect（本機版不需要預先連線）
    html = re.sub(
        r'\s*<link rel="preconnect" href="https://fonts\.googleapis\.com">\n',
        "\n",
        html,
    )
    html = re.sub(
        r'\s*<link rel="preconnect" href="https://fonts\.gstatic\.com" crossorigin>\n',
        "\n",
        html,
    )

    # 字型 stylesheet 改成本機檔案
    html = re.sub(
        r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/css2\?[^"]*">',
        '<link rel="stylesheet" href="vendor/fonts/fonts.css">',
        html,
    )

    # three.js / OrbitControls.js 改成本機檔案
    html = html.replace(
        f'<script src="{THREE_URL}"></script>',
        '<script src="vendor/three/three.min.js"></script>',
    )
    html = html.replace(
        f'<script src="{ORBIT_URL}"></script>',
        '<script src="vendor/three/OrbitControls.js"></script>',
    )

    remaining = re.findall(r'https?://[a-zA-Z0-9./?_=&%:;@+-]+', html)
    if remaining:
        print("警告：index.html 裡還留著外部網址，請人工檢查：")
        for u in remaining:
            print(f"  - {u}")
    else:
        print("確認：app/www/index.html 裡沒有任何外部網址。")

    html = wrap_as_standalone_document(html)

    APP_WWW.mkdir(parents=True, exist_ok=True)
    (APP_WWW / "index.html").write_text(html, encoding="utf-8")
    print(f"已寫入 {APP_WWW / 'index.html'}")


def read_src(rel: str) -> str:
    # 統一成 LF：Windows 上 Git 可能把檔案換成 CRLF，組出來的結果還是要一樣
    return (SRC_DIR / rel).read_text(encoding="utf-8").replace("\r\n", "\n")


def assemble() -> None:
    lines = (SRC_DIR / "manifest.txt").read_text(encoding="utf-8").splitlines()
    order = [s.strip() for s in lines if s.strip() and not s.strip().startswith("#")]
    errors = []
    dupes = sorted({f for f in order if order.count(f) > 1})
    if dupes:
        errors.append("manifest.txt 有重複的檔案：" + "、".join(dupes))
    missing = [f for f in order if not (SRC_DIR / f).is_file()]
    if missing:
        errors.append("manifest.txt 列了但找不到的檔案：" + "、".join(missing))
    on_disk = sorted(p.relative_to(SRC_DIR).as_posix() for p in SRC_DIR.rglob("*")
                     if p.suffix in (".js", ".css"))
    unlisted = [f for f in on_disk if f not in order]
    if unlisted:
        errors.append("game/src/ 裡有檔案沒列在 manifest.txt（要加進去才會組進遊戲）：" + "、".join(unlisted))
    css = [f for f in order if f.endswith(".css")]
    if css != ["style.css"]:
        errors.append(f"manifest.txt 要剛好有一個 style.css，現在是：{css}")
    if errors:
        sys.exit("組合失敗：\n- " + "\n- ".join(errors))

    html = read_src("index.html")
    for mark in ("/*@STYLE*/\n", "/*@SCRIPT*/\n"):
        if html.count(mark) != 1:
            sys.exit(f"組合失敗：index.html 裡的 {mark.strip()} 要剛好出現一次")
    script = "".join(read_src(f) for f in order if f.endswith(".js"))
    html = html.replace("/*@STYLE*/\n", read_src("style.css")).replace("/*@SCRIPT*/\n", script)
    SRC_HTML.write_text(html, encoding="utf-8", newline="")
    print(f"已組合 {len(order)} 個原始檔 → {SRC_HTML.relative_to(ROOT)}（{html.count(chr(10))} 行）")


def main() -> None:
    assemble()
    if "--assemble-only" in sys.argv[1:]:
        return
    manifest: list = []
    build_three(manifest)
    build_fonts(manifest)
    build_html()
    if VOICE_SRC.exists():
        shutil.rmtree(APP_WWW / "voice", ignore_errors=True)
        shutil.copytree(VOICE_SRC, APP_WWW / "voice")
        print(f"已複製配音：{APP_WWW / 'voice'}")

    manifest_path = VENDOR / "LICENSES.json"
    manifest_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"已寫入授權與雜湊清單：{manifest_path}（共 {len(manifest)} 個檔案）")
    print("完成。預覽方式見 README.md。")


if __name__ == "__main__":
    main()
