#!/usr/bin/env python3
"""發布前的一鍵流程：組合原始碼 → 檢查 → 建置離線版 → 檢查離線版。

用法：
    python tools/release.py

任何一步失敗就停下來。
新專案還沒有部署目標（docs/TECH.md 的 T4），所以這個腳本**不會部署**。
要部署前先問使用者，決定目標後再把部署步驟加回來。
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def step(title: str, cmd: list) -> None:
    print(f"\n▶ {title}")
    r = subprocess.run(cmd, cwd=ROOT)
    if r.returncode != 0:
        print(f"✗ {title} 失敗，停止。")
        sys.exit(1)


def main() -> None:
    py = sys.executable
    step("組合原始碼 game/src → game/lolo-isles.html", [py, "tools/build_app.py", "--assemble-only"])
    step("檢查網頁版", [py, "tools/check.py"])
    step("建置離線版 app/www", [py, "tools/build_app.py"])
    step("檢查離線版", [py, "tools/check.py", "--app"])
    print("\n完成。還沒有部署目標（docs/TECH.md T4），沒有部署；本機預覽方式見 README.md。")


if __name__ == "__main__":
    main()
