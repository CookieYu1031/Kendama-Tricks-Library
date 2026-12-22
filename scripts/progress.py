"""開發進度整理（git 提交時自動執行，也可手動：python scripts/progress.py）

1. docs/進度.md：勾選的項目（- [x]）自動移到「已完成」並加上日期；「已完成」只留最近 KEEP 筆，更舊的刪除（細節查 git log）。
2. 檢查文件（CLAUDE.md、README.md、docs/*.md）裡用反引號寫的專案路徑是否還存在，列出失效的（代表描述過時，要改或刪）。

--hook：給 .githooks/pre-commit 用，整理後自動把 docs/進度.md 加進這次提交；失效路徑只警告、不擋提交。
"""
import datetime
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROGRESS = ROOT / "docs" / "進度.md"
DOCS = [ROOT / "CLAUDE.md", ROOT / "README.md", *sorted((ROOT / "docs").glob("*.md"))]
DONE_HEAD = "## 已完成"
KEEP = 10
TOP = {"data", "web", "scripts", "docs", "images", ".github", ".vscode", ".githooks"}
GENERATED = ("web/data.js", "web/img", "dist", ".shots")  # 產生檔：不存在也正常
CHECK_RE = re.compile(r"^- \[[xX]\]\s*(.+)$")


def tidy(text):
    """回傳 (新內容, 移動筆數, 刪除筆數)"""
    lines = text.split("\n")
    if DONE_HEAD not in [l.strip() for l in lines]:
        lines += ["", DONE_HEAD]
    today = datetime.date.today().isoformat()
    moved, kept = [], []
    for line in lines:
        m = CHECK_RE.match(line.strip())
        if m:
            moved.append(f"- {today} {m.group(1).strip()}")
        else:
            kept.append(line)
    start = next(i for i, l in enumerate(kept) if l.strip() == DONE_HEAD)
    end = next((i for i in range(start + 1, len(kept)) if kept[i].startswith("## ")), len(kept))
    body = [l for l in kept[start + 1:end] if l.strip().startswith("- ")]
    others = [l for l in kept[start + 1:end] if l.strip() and not l.strip().startswith("- ")]  # 段落說明
    done = moved[::-1] + body  # 新的在上
    dropped = max(0, len(done) - KEEP)
    section = [DONE_HEAD, *others, *done[:KEEP]]
    out = kept[:start] + section + ([""] if end < len(kept) else []) + kept[end:]
    return re.sub(r"\n{3,}", "\n\n", "\n".join(out)).rstrip("\n") + "\n", len(moved), dropped


def dead_paths():
    found = []
    for doc in DOCS:
        if not doc.exists():
            continue
        for n, line in enumerate(doc.read_text(encoding="utf-8-sig").split("\n"), 1):
            for ref in re.findall(r"`([^`\s]+)`", line):
                path = ref.split("#")[0].rstrip("/")
                if "/" not in path or re.search(r"[<>*|{}()]", path) or path.split("/")[0] not in TOP:
                    continue
                if path.startswith(GENERATED) or (ROOT / path).exists():
                    continue
                found.append(f"{doc.relative_to(ROOT).as_posix()}:{n}  `{ref}`")
    return found


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    hook = "--hook" in sys.argv
    if PROGRESS.exists():
        old = PROGRESS.read_text(encoding="utf-8-sig")
        new, moved, dropped = tidy(old)
        if new != old:
            PROGRESS.write_text(new, encoding="utf-8", newline="\n")
            print(f"進度：{moved} 項移到已完成，刪除 {dropped} 筆舊紀錄")
            if hook:
                subprocess.run(["git", "add", str(PROGRESS)], cwd=ROOT)
    dead = dead_paths()
    if dead:
        print("文件裡的路徑已不存在（描述可能過時，請修改或刪除）：")
        print("\n".join("  " + d for d in dead))


if __name__ == "__main__":
    main()
