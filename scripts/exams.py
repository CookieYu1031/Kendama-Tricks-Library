"""讀 data/exams.md，轉成網站用的 exams 結構（單位 > 級別 > 區段 > 格子）。"""
import re

import sync

SLOT_RE = re.compile(r"^(\d+)\s*[:：]\s*(.*)$")
LINE_RE = re.compile(r"^( *)-\s*(.*?)\s*$")


def title(text):
    """「台 | 日 | 英」→ {tw, jp, en}，缺的為空字串。"""
    parts = [s.strip() for s in text.split("|")] + ["", "", "", ""]
    return {"tw": parts[0], "jp": parts[1], "en": parts[2], "flag": parts[3]}


def trick_index(tricks):
    index = {}
    for tid, t in tricks.items():
        names = [tid] + [sync.get(t["front"], k) for k in ("tw", "jp", "en", "cn", "hk")]
        for name in names + sync.split_list(sync.get(t["front"], "alias")):
            if name:
                index.setdefault(name.lower(), set()).add(tid)
    return index


def make_slot(no, text, index):
    text = text.strip()
    if "*" in text:
        name = text.split("*")[0].rstrip(" \t(（")
        return {"no": no, "name": name.strip(), "trick": None}
    found = sorted(index.get(text.lower(), [])) if text else []
    return {"no": no, "name": text, "trick": found[0] if found else None}


def parse(tricks):
    if not sync.EXAMS.exists():
        return []
    index = trick_index(tricks)
    exams = []
    org = level = section = None
    for line in sync.read(sync.EXAMS).split("\n"):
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
                section["slots"].append(make_slot(slot.group(1), slot.group(2), index))
    return exams
