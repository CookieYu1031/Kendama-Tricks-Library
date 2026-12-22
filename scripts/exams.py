"""讀 data/kentei/Kentei_*.md，轉成網站用的 exams 結構（單位 > 級別 > 區段 > 格子）。"""
import re

import sync

SLOT_RE = re.compile(r"^(\d+)\s*[:：]\s*(.*)$")
LINE_RE = re.compile(r"^( *)-\s*(.*?)\s*$")


def title(text):
    """「台 | 日 | 英」→ {tw, jp, en}，缺的為空字串。"""
    parts = [s.strip() for s in text.split("|")] + ["", "", "", ""]
    return {"tw": parts[0], "jp": parts[1], "en": parts[2], "flag": parts[3]}


def trick_index(tricks):
    return sync.trick_index(tricks)


def make_slot(no, text, index, tricks):
    text = text.strip()
    if "*" in text:
        name = text.split("*")[0].rstrip(" \t(（")
        return {"no": no, "name": name.strip(), "trick": None}
    status, tid, _ = sync.resolve_slot(text, index, tricks)
    return {"no": no, "name": text, "trick": tid if status in ("found", "multi") else None}


def parse(tricks):
    texts = [sync.read(p) for p in sync.KENTEI_FILES if p.exists()]
    index = trick_index(tricks)
    exams = []
    org = level = section = None
    for line in "\n".join(texts).split("\n"):
        m = LINE_RE.match(line)
        if not m or not line.strip():
            continue
        depth, text = len(m.group(1)) // 2, m.group(2)
        if depth == 0:
            org = {**title(text), "levels": []}
            org.pop("flag", None)
            exams.append(org)
            level = section = None
        elif depth == 1 and org is not None:
            level = {**title(text), "sections": []}
            level["menu"] = level.pop("flag") in ("選單", "menu")  # 第 4 欄寫「選單」：先列出區段目錄，點進去才有格子
            org["levels"].append(level)
            section = None
        elif depth >= 2 and level is not None:
            slot = SLOT_RE.match(text)
            if depth == 2 and not slot:
                section = {"label": title(text), "slots": []}
                section["label"].pop("flag", None)
                level["sections"].append(section)
            elif slot:
                if depth == 2:  # 第 2 層直接是格子：放進沒有標籤的區段
                    if section is None or section["label"] is not None:
                        section = {"label": None, "slots": []}
                        level["sections"].append(section)
                elif section is None:
                    continue
                section["slots"].append(make_slot(slot.group(1), slot.group(2), index, tricks))
    return exams
