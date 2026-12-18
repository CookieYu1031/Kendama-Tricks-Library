"""招式檔 (category / hold) 與區域檔的雙向同步。

用法：
    python scripts/sync.py          同步一次
    python scripts/sync.py --watch  持續監看，存檔後自動同步

三方比對：拿上次同步結果 (scripts/.sync-state.json) 判斷哪一邊新增或刪除。
"""
import json
import re
import subprocess
import sys
import time
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AREAS = ROOT / "data" / "tags"
TRICKS = ROOT / "data" / "tricks"
IMAGES = ROOT / "images"
EXAMS = ROOT / "data" / "exams.md"
STATE = ROOT / "scripts" / ".sync-state.json"

HOLDS = {"ken": "持劍", "tama": "持球", "string": "持線"}
SECTION_TO_HOLD = {v: k for k, v in HOLDS.items()}
ID_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
COMMENT_RE = re.compile(r"(^|\s+)#(\s.*)?$")
FRONT_RE = re.compile(r"\A---\n(.*?)\n---[ \t]*(?:\n|\Z)(.*)\Z", re.S)


class DataError(Exception):
    pass


def read(path):
    return path.read_text(encoding="utf-8-sig").replace("\r\n", "\n")


def write(path, text):
    if not path.exists() or read(path) != text:
        path.write_text(text, encoding="utf-8", newline="\n")
        print(f"  寫入 {path.relative_to(ROOT).as_posix()}")


def split_front(path):
    m = FRONT_RE.match(read(path))
    if not m:
        raise DataError(f"{path.name}：找不到開頭的 --- 屬性區塊")
    return m.group(1).split("\n"), m.group(2)


def get(lines, key):
    for line in lines:
        k, sep, v = line.partition(":")
        if sep and k.strip() == key:
            return v.strip() if key == "note" else COMMENT_RE.sub("", v).strip()
    return ""


def put(lines, key, value):
    """改屬性值並保留行尾註解；沒有該屬性就補在最後。"""
    for i, line in enumerate(lines):
        k, sep, v = line.partition(":")
        if sep and k.strip() == key:
            if COMMENT_RE.sub("", v).strip() != value:
                m = COMMENT_RE.search(v)
                comment = "    " + m.group(0).strip() if m else ""
                lines[i] = f"{key}: {value}{comment}"
            return
    lines.append(f"{key}: {value}")


def strip_comments(lines):
    """填寫說明只留在 _template.md，一般資料檔不需要。"""
    return [line if line.startswith("note:") else COMMENT_RE.sub("", line) for line in lines]


def split_list(value):
    return [s.strip() for s in re.split(r"[;；]", value) if s.strip()]


def check_videos(tid, front):
    """只警告不中止：標題超長或缺網址。"""
    for n in range(1, 5):
        value = get(front, f"video{n}")
        if not value:
            continue
        title, sep, url = (s.strip() for s in value.partition("|"))
        width = sum(2 if unicodedata.east_asian_width(c) in "WF" else 1 for c in title)
        if not sep or not url.startswith(("http://", "https://")):
            print(f"  警告 {tid}.md：video{n} 格式應為「標題 | 網址」")
        elif width > 6:
            print(f"  警告 {tid}.md：video{n} 標題「{title}」超過 3 全形字")


def check_exams(tricks):
    """exams.md 只讀不改：填的招式名要能對到招式檔。含 * 的行是特殊項目，略過。"""
    if not EXAMS.exists():
        return
    index = {}
    for tid, t in tricks.items():
        names = [tid] + [get(t["front"], k) for k in ("tw", "jp", "en", "cn", "hk")]
        for name in names + split_list(get(t["front"], "alias")):
            if name:
                index.setdefault(name.lower(), set()).add(tid)
    missing = []
    for line in read(EXAMS).split("\n"):
        m = re.match(r"^\s*-\s*\d+\s*[:：]\s*(\S.*?)\s*$", line)
        if not m or "*" in m.group(1):
            continue
        name = m.group(1)
        found = index.get(name.lower(), set())
        if not found and name not in missing:
            missing.append(name)
        elif len(found) > 1:
            print(f"  警告 exams.md：「{name}」對到多個招式 {sorted(found)}，請改填 id")
    if missing:
        print("  警告 exams.md：還沒有招式檔的名稱：" + "、".join(missing))


def load_area(path):
    front, body = split_front(path)
    area = {"path": path, "front": front, "tw": get(front, "tw"),
            "entries": {}, "kids": {}, "names": {}}
    section, base = None, None
    for line in re.sub(r"<!--.*?-->", "", body, flags=re.S).split("\n"):
        if not line.strip():
            continue
        head = re.match(r"^##\s*(\S+)\s*$", line)
        if head and head.group(1) in SECTION_TO_HOLD:
            section, base = SECTION_TO_HOLD[head.group(1)], None
            continue
        item = re.match(r"^(\s*)-\s+(\S+)\s*(.*?)\s*$", line)
        if not item:
            raise DataError(f"{path.name}：看不懂這行「{line.strip()}」")
        indent, tid, name = item.groups()
        if not ID_RE.match(tid):
            raise DataError(f"{path.name}：「{tid}」不是合法 id（英文小寫，空白改 -）")
        area["names"].setdefault(tid, name)
        if indent:
            if base is None:
                raise DataError(f"{path.name}：延伸招「{tid}」上面沒有基礎招")
            if tid not in area["kids"][base]:
                area["kids"][base].append(tid)
        else:
            base = tid
            area["entries"].setdefault(tid, []).append(section)
            area["kids"].setdefault(tid, [])
    return area


def load():
    if not AREAS.is_dir():
        raise DataError("找不到 data/tags 資料夾")
    areas = {p.stem: load_area(p) for p in sorted(AREAS.glob("*.md"))
             if not p.name.startswith("_")}
    tricks = {}
    for p in sorted(TRICKS.rglob("*.md")):
        if not p.name.startswith("_"):
            if p.stem in tricks:
                raise DataError(f"招式 {p.stem} 有兩個檔案："
                                f"{tricks[p.stem]['path']} 與 {p}，請刪掉一個")
            front, body = split_front(p)
            tricks[p.stem] = {"path": p, "front": front, "body": body}
    return areas, tricks


def load_copies():
    """其他類型資料夾中的副本：_<招式id>.md（最外層的 _template.md 不算）。"""
    copies = {}
    for p in sorted(TRICKS.glob("*/_*.md")):
        copies.setdefault(p.stem[1:], []).append(p)
    return copies


def merge_copies(tricks, copies, old_text):
    """本檔與副本任一邊改過，就以改過的內容為準。回傳本檔已刪除、要清掉的副本。"""
    orphans = []
    for tid, paths in copies.items():
        base = old_text.get(tid)
        if tid not in tricks:
            if base is not None and all(read(p).strip() == base for p in paths):
                orphans += paths
                continue
            raise DataError(f"{paths[0].name} 找不到本檔 {tid}.md；"
                            "要刪招式請連副本一起刪")
        main = read(tricks[tid]["path"]).strip()
        texts = {read(p).strip(): p for p in [tricks[tid]["path"], *paths]}
        changed = [t for t in texts if t != base] if base is not None else \
                  [t for t in texts if t != main] or [main]
        if len(changed) > 1:
            raise DataError(f"{tid} 的本檔與副本改成了不同內容，請留一種："
                            + "、".join(texts[t].relative_to(ROOT).as_posix() for t in changed))
        if changed and changed[0] != main:
            m = FRONT_RE.match(changed[0] + "\n")
            if not m:
                raise DataError(f"{texts[changed[0]].name}：找不到開頭的 --- 屬性區塊")
            tricks[tid].update(front=m.group(1).split("\n"), body=m.group(2))
    return orphans


def new_trick(tid, name, hold, known):
    front, body = split_front(TRICKS / "_template.md")
    put(front, "id", tid)
    put(front, "tw", name)
    put(front, "en", tid.replace("-", " ").title())
    put(front, "hold", hold)
    print(f"  新招式 {tid}（en 由 id 推得，請確認）")
    known[tid] = {"path": TRICKS / f"{tid}.md", "front": front, "body": body}


def sync():
    areas, tricks = load()
    state = json.loads(read(STATE)) if STATE.exists() else {}
    old_pairs = {tuple(x) for x in state.get("pairs", [])}
    old_kids = {tuple(x) for x in state.get("kids", [])}
    old_hold = state.get("hold", {})
    copies = load_copies()
    orphans = merge_copies(tricks, copies, state.get("text", {}))

    by_name = {}
    for aid, a in areas.items():
        if a["tw"] in by_name:
            raise DataError(f"兩個區域檔的 tw 都是「{a['tw']}」")
        by_name[a["tw"]] = aid

    # 1. 類別：招式檔 vs 區域檔
    from_tricks = set()
    for tid, t in tricks.items():
        for name in split_list(get(t["front"], "category")):
            if name in by_name:
                from_tricks.add((by_name[name], tid))
            else:
                print(f"  警告 {tid}.md：沒有名為「{name}」的類別")
    from_areas = {(aid, tid) for aid, a in areas.items() for tid in a["entries"]}
    pairs = (from_tricks & from_areas) | ((from_tricks | from_areas) - old_pairs)

    # 2. 持法：招式檔的 hold vs 區域檔的分段
    hold = {}
    for tid in set(tricks) | {t for _, t in from_areas}:
        mine = get(tricks[tid]["front"], "hold") if tid in tricks else ""
        if mine and mine not in HOLDS:
            raise DataError(f"{tid}.md：hold 只能填 ken / tama / string，現在是「{mine}」")
        found = {s for a in areas.values() for s in a["entries"].get(tid, []) if s}
        old = old_hold.get(tid)
        if old and mine and mine != old:
            hold[tid] = mine
            continue
        changed = found - {old} if old else found
        if (mine and not old) or not changed:
            hold[tid] = mine or old or "ken"
        elif len(changed) == 1:
            hold[tid] = changed.pop()
        else:
            raise DataError(f"{tid} 同時被放在多個持法分段，請只保留一種")

    # 3. 延伸招：同一基礎招在各區的延伸招保持一致
    kids = {}
    for a in areas.values():
        for base, children in a["kids"].items():
            for child in children:
                kids.setdefault(base, {})[child] = True
    for base, child in old_kids:
        holders = [a for aid, a in areas.items()
                   if (aid, base) in old_pairs and base in a["entries"]]
        if any(child not in a["kids"][base] for a in holders):
            kids.get(base, {}).pop(child, None)

    # 4. 補建缺少的招式檔
    names = {}
    for a in areas.values():
        for tid, name in a["names"].items():
            if name:
                names.setdefault(tid, name)
    wanted = [t for _, t in sorted(pairs)]
    wanted += [c for base in set(wanted) for c in kids.get(base, {})]
    for tid in wanted:
        if tid not in tricks:
            new_trick(tid, names.get(tid, ""), hold.get(tid, "ken"), tricks)

    # 5. 寫回招式檔
    for tid, t in tricks.items():
        current = split_list(get(t["front"], "category"))
        result = [n for n in current
                  if n not in by_name or (by_name[n], tid) in pairs]
        result += [areas[aid]["tw"] for aid, x in sorted(pairs)
                   if x == tid and areas[aid]["tw"] not in result]
        check_videos(tid, t["front"])
        put(t["front"], "category", "; ".join(result))
        put(t["front"], "hold", hold.get(tid) or get(t["front"], "hold") or "ken")
        body = re.sub(r"<!--.*?-->", "", t["body"], flags=re.S).strip()
        write(t["path"], "\n".join(["---", *strip_comments(t["front"]), "---", ""])
              + (f"\n{body}\n" if body else ""))

    # 招式檔依類型分資料夾：第一個 category；延伸招跟著基礎招；都沒有就留在最外層
    def first_area(tid):
        names = split_list(get(tricks[tid]["front"], "category"))
        return next((by_name[n] for n in names if n in by_name), None)

    for aid in [*areas, "other"]:
        (TRICKS / aid).mkdir(exist_ok=True)
        (IMAGES / aid).mkdir(parents=True, exist_ok=True)
    for tid, t in tricks.items():
        folder = first_area(tid)
        if not folder:
            folder = next((first_area(base) for base, children in kids.items()
                           if tid in children and base in tricks and first_area(base)), None)
        # 沒有類型也不是延伸招（多半是檢定專用招）放 other
        target = TRICKS / (folder or "other") / f"{tid}.md"
        if t["path"] != target:
            target.parent.mkdir(exist_ok=True)
            t["path"].replace(target)
            t["path"] = target
            print(f"  移到 {target.relative_to(ROOT).as_posix()}")

    # 圖片跟著本檔放同名資料夾（不做副本）
    for img in sorted(IMAGES.rglob("*")):
        if img.suffix.lower() not in (".svg", ".png") or img.stem not in tricks:
            continue
        target = IMAGES / tricks[img.stem]["path"].parent.relative_to(TRICKS) / img.name
        if img == target:
            continue
        if target.exists():
            print(f"  警告：圖片重複 {img.relative_to(ROOT).as_posix()}，"
                  f"已有 {target.relative_to(ROOT).as_posix()}")
        else:
            img.replace(target)
            print(f"  移到 {target.relative_to(ROOT).as_posix()}")

    # 其他類型的資料夾放同內容的副本
    for p in orphans:
        p.unlink()
        print(f"  刪除 {p.relative_to(ROOT).as_posix()}")
    texts = {}
    for tid, t in tricks.items():
        text = read(t["path"])
        texts[tid] = text.strip()
        wanted_copies = {TRICKS / by_name[n] / f"_{tid}.md"
                         for n in split_list(get(t["front"], "category"))
                         if n in by_name and TRICKS / by_name[n] != t["path"].parent}
        for p in set(copies.get(tid, [])) - wanted_copies:
            p.unlink()
            print(f"  刪除 {p.relative_to(ROOT).as_posix()}")
        for p in sorted(wanted_copies):
            write(p, text)

    def label(tid):
        tw = get(tricks[tid]["front"], "tw") if tid in tricks else ""
        return f"{tid} {tw}".rstrip()

    # 6. 寫回區域檔
    new_kids = []
    for aid, a in areas.items():
        order = [t for t in a["entries"] if (aid, t) in pairs]
        order += sorted(t for x, t in pairs if x == aid and t not in order)
        out = ["---", *strip_comments(a["front"]), "---", ""]
        for key, title in HOLDS.items():
            out.append(f"## {title}")
            for tid in order:
                if hold.get(tid, "ken") != key:
                    continue
                out.append(f"- {label(tid)}")
                for child in kids.get(tid, {}):
                    if child in tricks:
                        out.append(f"  - {label(child)}")
                        new_kids.append([tid, child])
            out.append("")
        write(a["path"], "\n".join(out))

    lost = {b for b, _ in old_kids} - {t for _, t in pairs}
    for base in sorted(lost):
        print(f"  注意：{base} 已不在任何類別，它的延伸招清單一併移除")

    check_exams(tricks)

    state = {"pairs": sorted(map(list, pairs)),
             "kids": sorted({tuple(k) for k in new_kids}),
             "hold": {t: h for t, h in sorted(hold.items())},
             "text": dict(sorted(texts.items()))}
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=1),
                     encoding="utf-8", newline="\n")

    # 資料有效就順便更新網站
    builder = ROOT / "scripts" / "build.py"
    if builder.exists() and (ROOT / "web").is_dir():
        subprocess.run([sys.executable, str(builder)])


def run():
    try:
        sync()
        return True
    except DataError as e:
        print(f"同步中止（沒有改任何檔案）：{e}")
        return False


def snapshot():
    return {p: p.stat().st_mtime_ns for d in (AREAS, TRICKS, IMAGES)
            for p in d.rglob("*") if p.is_file()} | (
        {EXAMS: EXAMS.stat().st_mtime_ns} if EXAMS.exists() else {})


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    if "--watch" not in sys.argv:
        sys.exit(0 if run() else 1)
    print("監看中，存檔後自動同步（Ctrl+C 結束）", flush=True)
    seen = None
    while True:
        now = snapshot()
        if now != seen:
            time.sleep(1)  # 等編輯器寫完
            if snapshot() == now:
                # 另開行程執行，腳本改版後監看端不會沿用舊邏輯
                subprocess.run([sys.executable, __file__])
                seen = snapshot()
                print(f"[{time.strftime('%H:%M:%S')}] 已檢查", flush=True)
        time.sleep(1)


if __name__ == "__main__":
    main()
