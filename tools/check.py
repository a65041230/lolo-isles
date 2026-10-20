#!/usr/bin/env python3
"""發布前的自動檢查：把每次都要手動做的檢查集中成一個指令。

用法：
    python tools/check.py            # 檢查 game/lolo-isles.html
    python tools/check.py --app      # 另外檢查 app/www/index.html（離線版不能有任何外部網址）

檢查項目：
1. JavaScript 語法（用 node --check）
2. 說明文字紅線字詞（只允許出現在「我們不說…」這類否定說明裡）
3. 第三方 SDK／分析／廣告關鍵字
4. 外部網址白名單（網頁版只能連字型與 three.js；離線版一個都不能有）
5. 全域 [hidden] 規則還在（避免 display 規則蓋過 hidden 屬性）

全部通過回傳 0，有任何一項失敗回傳 1。
"""
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_HTML = ROOT / "game" / "lolo-isles.html"
APP_HTML = ROOT / "app" / "www" / "index.html"

RED_LINES = ["提升IQ", "提升 IQ", "開發右腦", "鍛鍊前額葉", "治療ADHD", "治療 ADHD", "保證成績", "激發音樂天分"]
# 紅線字詞出現在這些否定說明裡是可以的（例如「我們不說『開發右腦』」）
RED_LINE_OK = ["不說", "不這樣說", "不宣稱", "沒有根據"]

SDK_WORDS = ["google-analytics", "googletagmanager", "gtag(", "firebase", "sentry", "admob",
             "facebook.net", "mixpanel", "amplitude", "hotjar", "clarity.ms", "segment.com"]

WEB_HOSTS = {"cdnjs.cloudflare.com", "cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"}

URL_RE = re.compile(r"""https?://([a-zA-Z0-9.-]+)""")


def check_syntax(html: str) -> list:
    scripts = re.findall(r"<script>(.*?)</script>", html, flags=re.S)
    if not scripts:
        return ["找不到內嵌的 <script>"]
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write("\n;\n".join(scripts))
        path = f.name
    try:
        r = subprocess.run(["node", "--check", path], capture_output=True, text=True, encoding="utf-8")
    except FileNotFoundError:
        return ["找不到 node，無法做語法檢查"]
    finally:
        Path(path).unlink(missing_ok=True)
    return [] if r.returncode == 0 else ["語法錯誤：\n" + r.stderr.strip()]


def check_red_lines(html: str) -> list:
    errors = []
    for n, line in enumerate(html.splitlines(), 1):
        for word in RED_LINES:
            if word in line and not any(ok in line for ok in RED_LINE_OK):
                errors.append(f"第 {n} 行有紅線字詞「{word}」")
    return errors


def check_sdk(html: str) -> list:
    low = html.lower()
    return [f"出現第三方 SDK 關鍵字「{w}」" for w in SDK_WORDS if w in low]


def check_urls(html: str, allowed: set) -> list:
    hosts = sorted(set(URL_RE.findall(html)))
    # w3.org 只是 SVG 的命名空間字串，瀏覽器不會真的連過去
    bad = [h for h in hosts if h not in allowed and h != "www.w3.org"]
    return [f"不在白名單的外部網址：{h}" for h in bad]


def check_hidden_rule(html: str) -> list:
    return [] if re.search(r"\[hidden\]\s*\{\s*display:\s*none\s*!important", html) else ["缺少全域 [hidden] { display: none !important; } 規則"]


def run(name: str, path: Path, allowed_hosts: set) -> bool:
    print(f"== {name}：{path.relative_to(ROOT)}")
    if not path.exists():
        print("  FAIL 檔案不存在")
        return False
    html = path.read_text(encoding="utf-8")
    checks = [
        ("語法", check_syntax(html)),
        ("紅線字詞", check_red_lines(html)),
        ("第三方 SDK", check_sdk(html)),
        ("外部網址", check_urls(html, allowed_hosts)),
        ("[hidden] 規則", check_hidden_rule(html)),
    ]
    ok = True
    for label, errors in checks:
        if errors:
            ok = False
            print(f"  FAIL {label}")
            for e in errors:
                print(f"       {e}")
        else:
            print(f"  PASS {label}")
    return ok


def main() -> int:
    ok = run("網頁版", SRC_HTML, WEB_HOSTS)
    if "--app" in sys.argv:
        ok = run("離線版", APP_HTML, set()) and ok
    print("全部通過" if ok else "有檢查沒過，先修好再發布")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
