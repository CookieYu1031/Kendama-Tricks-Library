"""招式檔 (category / hold) 與區域檔的雙向同步。

用法：
    python scripts/sync.py          同步一次
    python scripts/sync.py --watch  持續監看，存檔後自動同步

三方比對：拿上次同步結果 (scripts/.sync-state.json) 判斷哪一邊新增或刪除。

檢定招式：架構在 data/kentei/Kentei_*.md，招式在 data/kentei/ 底下對應級別的資料夾，
做法與類型標籤相同（本檔 + `_<id>.md` 副本，雙向同步）。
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
GRIPS = ROOT / "data" / "grip"
KENTEI = ROOT / "data" / "kentei"
KENTEI_FILES = [KENTEI / "Kentei_JKA.md", KENTEI / "Kentei_GLOKEN.md"]  # 順序即網站上單位的順序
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
            return v.strip() if key.startswith(("note_", "desc_")) else COMMENT_RE.sub("", v).strip()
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
    return [line if line.startswith(("note_", "desc_")) else COMMENT_RE.sub("", line) for line in lines]


def split_list(value):
    return [s.strip() for s in re.split(r"[;；]", value) if s.strip()]


NOTE_LINK_RE = re.compile(r"\[\[([^\[\]]+?)\]\]")


def check_note_links(tid, front, index):
    """備註裡的 [[招式]]／[[顯示文字|招式]] 要對得到招式（id、名稱或別稱）；對不到只警告。"""
    for lang in ("tw", "jp", "en"):
        for m in NOTE_LINK_RE.finditer(get(front, f"note_{lang}")):
            ref = m.group(1).rpartition("|")[2].strip()
            if ref.lower() not in index:
                print(f"  警告 {tid}.md：note_{lang} 的 [[{m.group(1)}]] 找不到對應招式")


def video_titles(value):
    """「中;日;英」→ {tw, jp, en}，缺的為空字串。"""
    parts = [s.strip() for s in re.split(r"[;；]", value)] + ["", "", ""]
    return dict(zip(("tw", "jp", "en"), parts[:3]))


def check_videos(tid, front):
    """只警告不中止：標題超長、有標題沒網址、網址格式不對。"""
    for n in range(1, 5):
        titles = get(front, f"video{n}_title")
        url = get(front, f"video{n}_link")
        if not titles and not url:
            continue
        if not url.startswith(("http://", "https://")):
            print(f"  警告 {tid}.md：video{n}_link 要填 http(s) 網址")
        for lang, title in video_titles(titles).items():
            width = sum(2 if unicodedata.east_asian_width(c) in "WF" else 1 for c in title)
            if width > 8:
                print(f"  警告 {tid}.md：video{n}_title 的{lang}標題「{title}」超過 8 半形字")


def trick_index(tricks):
    """名稱（id、台日英中港名、別稱，小寫）→ 招式 id 集合"""
    index = {}
    for tid, t in tricks.items():
        names = [tid] + [get(t["front"], k) for k in ("tw", "jp", "en", "cn", "hk")]
        for name in names + split_list(get(t["front"], "alias")):
            if name:
                index.setdefault(name.lower(), set()).add(tid)
    return index


def load_grips():
    """握持手勢：data/grip/<id>.md → {id: {path, front}}"""
    grips = {}
    if GRIPS.is_dir():
        for p in sorted(GRIPS.glob("*.md")):
            if not p.name.startswith("_"):
                front, _ = split_front(p)
                grips[p.stem] = {"path": p, "front": front}
    return grips


def grip_index(grips):
    """名稱（id、台日英名，小寫）→ 手勢 id 集合"""
    index = {}
    for gid, g in grips.items():
        for name in (gid, get(g["front"], "tw"), get(g["front"], "jp"), get(g["front"], "en")):
            if name:
                index.setdefault(name.lower(), set()).add(gid)
    return index


KANA_RE = re.compile(r"[ぁ-ゖァ-ヺー]")
HAN_RE = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff々〆]")
ASCII_NAME_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 \-_'.&()/,!+]*$")


def slugify(text):
    """英文名 → id：小寫、非英數改 -、去頭尾與重複 -"""
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def romaji(text):
    """日文 → 羅馬字（pykakasi，延遲載入：只有真的要轉拼音才需要）→ id 用的 slug"""
    try:
        import pykakasi
    except ImportError:
        raise DataError(f"「{text}」需要轉成羅馬字才能建檔，請先安裝：pip install pykakasi") from None
    parts = pykakasi.kakasi().convert(text)
    return slugify("-".join(x["hepburn"] for x in parts))


def resolve_slot(text, index, known):
    """解讀檢定格子的文字，回傳 (狀態, 招式id, 名稱或建檔規格)。
    狀態：empty 空格／star 特殊項目（含 *，不處理）／found 對到現有招式／multi 對到多個（取第一個）／
    new 對不到現有招式、但看得出是招式名稱（要建檔；第三項是規格 dict：
        {"id": 使用者寫的 id 或 None, "lang": tw|jp|en|id, "name": 名稱, "han": 純漢字視為日文}，
        id 到建檔時才決定）／
    bad 看不出是什麼（只警告）。這裡不轉拼音，所以不需要 pykakasi。"""
    text = text.strip()
    if not text:
        return "empty", None, ""
    if "*" in text:
        return "star", None, ""
    found = sorted(index.get(text.lower(), []))
    if len(found) > 1:
        return "multi", found[0], ""
    if found:
        return "found", found[0], ""
    parts = text.split(None, 1) + [""]
    first, rest = parts[0], parts[1].strip()
    if first in known:
        return "found", first, ""
    if ID_RE.match(first):
        if not rest:
            return "new", None, {"id": first, "lang": "id", "name": ""}
        if not rest.isascii():  # 「id 名稱」：腳本回寫格式，也允許手寫
            return "new", None, {"id": first, "lang": "jp" if KANA_RE.search(rest) else "tw", "name": rest}
        if slugify(rest) == first:  # 回寫格式：id + 英文名
            return "new", None, {"id": first, "lang": "en", "name": rest}
    if KANA_RE.search(text):
        return "new", None, {"id": None, "lang": "jp", "name": text}
    if ASCII_NAME_RE.match(text):
        return "new", None, {"id": None, "lang": "en", "name": text}
    if HAN_RE.search(text) and not re.search(r"[A-Za-z]", text):
        return "new", None, {"id": None, "lang": "jp", "name": text, "han": True}
    return "bad", None, ""


# ---- 檢定檔（Kentei_*.md）----
KSLOT_RE = re.compile(r"^(\d+)\s*[:：]\s*(.*)$")
KLINE_RE = re.compile(r"^( *)-\s*(.*?)\s*$")


def title_cols(text):
    """「台 | 日 | 英 | 旗標」→ 四欄（缺的為空字串）"""
    return ([c.strip() for c in text.split("|")] + ["", "", "", ""])[:4]


def load_kentei():
    """讀兩個檢定檔。每一行是一筆紀錄，改過的格子會依紀錄重寫，其他行原樣保留。
    回傳 {files: [{path, recs}], sections: [...], locs: {小寫路徑: 路徑}}；
    section 的 loc 是該區段招式所在的資料夾（相對 data/kentei）。"""
    dirs = {p.name.lower(): p.name for p in KENTEI.iterdir() if p.is_dir()} if KENTEI.is_dir() else {}
    files, sections, levels = [], [], []
    for path in KENTEI_FILES:
        if not path.exists():
            continue
        recs = []
        level = section = org = None
        for line in read(path).split("\n"):
            m = KLINE_RE.match(line) if line.strip() else None
            rec = {"kind": "raw", "raw": line}
            recs.append(rec)
            if not m:
                continue
            depth, text = len(m.group(1)) // 2, m.group(2)
            if depth == 0:
                rec["kind"] = "org"
                c = title_cols(text)
                org = c[2] or c[0]
                level = section = None
            elif depth == 1:
                c = title_cols(text)
                level = {"rec": rec, "tw": c[0], "en": c[2] or c[0], "org": org, "menu": c[3] in ("選單", "menu"),
                         "sections": []}
                rec["kind"] = "level"
                levels.append(level)
                section = None
            elif depth >= 2 and level is not None:
                slot = KSLOT_RE.match(text)
                if depth == 2 and not slot:
                    c = title_cols(text)
                    section = {"rec": rec, "level": level, "label": c[2] or c[0], "slots": [], "file": len(files)}
                    rec["kind"] = "section"
                    level["sections"].append(section)
                    sections.append(section)
                elif slot and (depth == 2 or section is not None):
                    if depth == 2 and (section is None or section["rec"] is not None):
                        section = {"rec": None, "level": level, "label": "", "slots": [], "file": len(files)}
                        level["sections"].append(section)
                        sections.append(section)
                    rec.update(kind="slot", depth=depth, no=slot.group(1), text=slot.group(2).strip(),
                               orig=slot.group(2).strip(), section=section)
                    section["slots"].append(rec)
        files.append({"path": path, "recs": recs})

    # 級別 → 資料夾（不分大小寫比對現有資料夾，沒有就用小寫名稱）；選單型級別的區段 → no<n>
    locs = {}

    def claim(loc, owner):
        key = loc.lower()
        if locs.get(key, (loc, owner))[1] is not owner:
            raise DataError(f"檢定檔的兩個級別對到同一個資料夾「{loc}」")
        locs[key] = (loc, owner)

    for level in levels:
        # 資料夾名＝「單位英文標題_級別英文標題」（例：JKA_Kyu、GLOKEN_basic），不分大小寫
        want = f"{level['org']}_{level['en']}" if level["org"] else level["en"]
        fresh = f"{level['org']}_{level['en'].lower()}" if level["org"] else level["en"].lower()  # 新建：單位前綴照寫、級別名小寫
        folder = dirs.get(want.lower(), fresh)
        level["legacy"] = dirs.get(level["en"].lower(), level["en"].lower())  # 舊命名（沒有單位前綴）
        if not level["menu"]:
            claim(folder, level)
        subs = {p.name.lower(): p.name for p in (KENTEI / folder).iterdir() if p.is_dir()} \
            if (KENTEI / folder).is_dir() else {}
        for sec in level["sections"]:
            if level["menu"] and sec["label"]:
                sub = re.sub(r"[.\s]", "", sec["label"]).lower()
                sec["loc"] = f"{folder}/{subs.get(sub, sub)}"
            else:
                sec["loc"] = folder
            claim(sec["loc"], level if not level["menu"] else sec)
            sec["legacy"] = level["legacy"] + sec["loc"][len(folder):]
        level["folder"] = folder
    return {"files": files, "sections": sections, "levels": levels,
            "locs": {k: v[0] for k, v in locs.items()}}


def migrate_folders(kt):
    """舊命名（級別資料夾沒有單位前綴）→ 新命名：資料夾與 images/kentei 對應資料夾直接改名，
    招式檔與圖片都跟著走；回傳 {小寫舊路徑: 新路徑}，供狀態檔的配對轉換。"""
    moved = {}
    for level in kt["levels"]:
        old, new = level["legacy"], level["folder"]
        if old.lower() == new.lower():
            continue
        moved[old.lower()] = new
        for base in (KENTEI, IMAGES / "kentei"):
            src, dst = base / old, base / new
            if not src.is_dir():
                continue
            if dst.is_dir() and dst.resolve() != src.resolve():  # 兩個都有：逐一搬進新資料夾
                for item in sorted(src.iterdir()):
                    if (dst / item.name).exists():
                        print(f"  警告：{item.relative_to(ROOT).as_posix()} 與新資料夾內容重複，未搬動")
                    else:
                        item.replace(dst / item.name)
                try:
                    src.rmdir()
                except OSError:
                    pass
            else:
                src.rename(dst)
            print(f"  資料夾改名 {src.relative_to(ROOT).as_posix()} → {dst.relative_to(ROOT).as_posix()}")
    return moved


def render_kentei(kfile):
    out = []
    for rec in kfile["recs"]:
        if rec["kind"] == "slot" and (rec.get("raw") is None or rec["text"] != rec["orig"]):
            out.append("  " * rec["depth"] + f"- {rec['no']} : {rec['text']}")
        else:
            out.append(rec["raw"])
    return "\n".join(out)


def kentei_loc(path, locs):
    """檔案所在的資料夾 → loc 字串；不屬於任何級別回傳 None"""
    try:
        rel = path.parent.relative_to(KENTEI).as_posix()
    except ValueError:
        return None
    return locs.get(rel.lower())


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
    files = sorted(TRICKS.rglob("*.md"))
    if KENTEI.is_dir():
        files += sorted(p for p in KENTEI.rglob("*.md") if p not in KENTEI_FILES)
    for p in files:
        if not p.name.startswith("_"):
            if p.stem in tricks:
                raise DataError(f"招式 {p.stem} 有兩個檔案："
                                f"{tricks[p.stem]['path']} 與 {p}，請刪掉一個")
            front, body = split_front(p)
            tricks[p.stem] = {"path": p, "front": front, "body": body}
    return areas, tricks


def load_copies():
    """其他類型／檢定資料夾中的副本：_<招式id>.md（最外層的 _template.md 不算）。"""
    copies = {}
    kentei = sorted(p for p in KENTEI.rglob("_*.md") if p.parent != KENTEI) if KENTEI.is_dir() else []
    for p in sorted(TRICKS.glob("*/_*.md")) + kentei:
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


def rel_dir(path):
    """招式檔所在資料夾（相對 data/tricks，檢定招式為 kentei/…）；圖片依此放同名資料夾"""
    try:
        return path.parent.relative_to(TRICKS)
    except ValueError:
        return Path("kentei") / path.parent.relative_to(KENTEI)


def new_trick(tid, hold, known, fields, how=""):
    """fields：{tw/jp/en: 名稱}；沒有 jp 也沒有 en 時，en 由 id 推得。how 是要印出的來源說明。"""
    front, body = split_front(TRICKS / "_template.md")
    fields = dict(fields)
    if not fields.get("jp") and not fields.get("en"):
        fields["en"] = tid.replace("-", " ").title()
    put(front, "id", tid)
    for k in ("tw", "jp", "en"):
        if fields.get(k):
            put(front, k, fields[k])
    put(front, "hold", hold)
    print(f"  新招式 {tid}（名稱欄位：{'、'.join(k for k in ('tw', 'jp', 'en') if fields.get(k))}；{how}）")
    known[tid] = {"path": TRICKS / f"{tid}.md", "front": front, "body": body}


def pristine(t):
    """還沒填過任何內容的招式：除了 id／名稱／分類／持法外的欄位全空，沒有內文"""
    keep = ("id", "tw", "jp", "en", "category", "hold")
    for line in t["front"]:
        k, sep, _ = line.partition(":")
        if sep and k.strip() not in keep and get(t["front"], k.strip()):
            return False
    return not re.sub(r"<!--.*?-->", "", t["body"], flags=re.S).strip()


def plan_new(spec, tricks, taken):
    """檢定格子的建檔規格 → (招式id, 欄位)。taken：這次同步已規劃的 {id: 規格鍵}，同名重複用同一招。"""
    lang, name = spec["lang"], spec["name"]
    fields = {lang: name} if name and lang != "id" else {}
    key = (spec["id"], lang, name.lower())
    if spec["id"]:
        taken.setdefault(spec["id"], key)
        how = "id 由你填寫"
        return spec["id"], fields, how
    for tid, k in taken.items():
        if k == key:
            return tid, fields, ""
    if lang == "jp":
        base, how = romaji(name), "id 由日文拼音產生，請確認"
        if spec.get("han"):
            print(f"  提醒：「{name}」是純漢字名稱，視為日文轉拼音，請確認")
    else:
        base, how = slugify(name), "id 由英文名產生"
    if not ID_RE.match(base):
        raise DataError(f"無法由名稱「{name}」產生合法 id（轉完是「{base}」），請改填「id 名稱」")
    tid, n = base, 2
    while tid in tricks or tid in taken:
        tid = f"{base}-{n}"
        n += 1
    if tid != base:
        print(f"  提醒：id「{base}」已被其他招式使用，「{name}」改用「{tid}」")
    taken[tid] = key
    return tid, fields, how


def sync():
    moved = migrate_folders(load_kentei()) if KENTEI.is_dir() else {}
    areas, tricks = load()
    state = json.loads(read(STATE)) if STATE.exists() else {}
    old_pairs = {tuple(x) for x in state.get("pairs", [])}
    old_kids = {tuple(x) for x in state.get("kids", [])}
    old_hold = state.get("hold", {})
    old_kpairs = {tuple(x) for x in state.get("kentei", [])}
    if moved:  # 舊狀態檔記的是沒有前綴的資料夾名
        def fix(loc):
            head, sep, tail = loc.partition("/")
            return moved[head.lower()] + sep + tail if head.lower() in moved else loc
        old_kpairs = {(fix(loc), tid) for loc, tid in old_kpairs}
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

    # 1b. 檢定：Kentei_*.md 的格子 vs 級別資料夾裡的招式檔（本檔與副本）
    kt = load_kentei()
    locs = kt["locs"]
    index = trick_index(tricks)
    md_pairs, md_new, slots_of, loc_order, kwarn = set(), {}, {}, [], {}
    taken_ids = {}
    for sec in kt["sections"]:
        fname = KENTEI_FILES[sec["file"]].name
        for rec in sec["slots"]:
            status, tid, spec = resolve_slot(rec["text"], index, tricks)
            if status == "new":
                tid, fields, how = plan_new(spec, tricks, taken_ids)
                md_new.setdefault(tid, (fields, how))
            if status in ("found", "multi", "new"):
                if status == "multi":
                    print(f"  警告 {fname}：「{rec['text']}」對到多個招式，請改填 id")
                md_pairs.add((sec["loc"], tid))
                slots_of.setdefault((sec["loc"], tid), []).append(rec)
                if sec["loc"] not in loc_order:
                    loc_order.append(sec["loc"])
                rec["tid"] = tid
            elif status == "bad":
                kwarn.setdefault(fname, [])
                if rec["text"] not in kwarn[fname]:
                    kwarn[fname].append(rec["text"])
    dir_pairs, unmapped = set(), set()
    for tid, t in tricks.items():
        for p in [t["path"], *copies.get(tid, [])]:
            if p.parent == TRICKS or TRICKS in p.parents:
                continue
            loc = kentei_loc(p, locs)
            if loc:
                dir_pairs.add((loc, tid))
            else:
                unmapped.add(p.parent.relative_to(KENTEI).as_posix() if p.parent != KENTEI else "（最外層）")
    for folder in sorted(unmapped):
        print(f"  警告：data/kentei/{folder} 沒有對應的檢定級別，裡面的招式會被移走（副本刪除）")
    kpairs = (md_pairs & dir_pairs) | ((md_pairs | dir_pairs) - old_kpairs)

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
    created = []
    for tid in wanted:
        if tid not in tricks:
            created.append(tid)
            new_trick(tid, hold.get(tid, "ken"), tricks,
                      {"tw": names[tid]} if names.get(tid) else {}, "en 由 id 推得，請確認")
    for tid in sorted(md_new):  # 檢定格子裡寫的新 id
        if tid not in tricks and any(t == tid for _, t in kpairs):
            created.append(tid)
            new_trick(tid, hold.get(tid, "ken"), tricks, md_new[tid][0], md_new[tid][1])

    # 4b. 改名偵測：這次剛建檔的招式只有一個，而上次同步時有一個「還沒填任何內容」的招式這次完全沒被引用，
    #     就視為你把名稱／id 改掉了——沿用舊檔改名，不留下兩個
    if len(created) == 1:
        new_id = created[0]
        was_used = {t for _, t in old_pairs} | {t for _, t in old_kpairs}
        used_now = {t for _, t in pairs} | {t for _, t in kpairs} | set(kids) | {c for v in kids.values() for c in v}
        cands = [t for t in sorted(was_used) if t in tricks and t != new_id and t not in used_now
                 and pristine(tricks[t]) and not any(i.stem == t for i in IMAGES.rglob("*") if i.is_file())]
        if len(cands) == 1:
            old_id = cands[0]
            old, new = tricks[old_id], tricks[new_id]
            derived = old_id.replace("-", " ").title()
            put(old["front"], "id", new_id)
            for k in ("tw", "jp", "en"):
                v = get(new["front"], k)
                if v:
                    put(old["front"], k, v)
                elif k == "en" and get(old["front"], "en") == derived:
                    put(old["front"], "en", "")
            tricks[new_id] = {"path": old["path"], "front": old["front"], "body": old["body"]}
            del tricks[old_id]
            hold.pop(old_id, None)
            for c in copies.get(old_id, []):
                c.unlink()
                print(f"  刪除 {c.relative_to(ROOT).as_posix()}")
            print(f"  改名 {old_id} → {new_id}（{old_id} 還沒填其他內容、這次沒被任何地方引用，視為改名而不是新增）")

    # 5. 寫回招式檔
    note_index = trick_index(tricks)
    grips = load_grips()
    for k, v in grip_index(grips).items():
        note_index.setdefault(k, set()).update(v)
    for gid, g in grips.items():
        for lang in ("tw", "jp", "en"):
            for m in NOTE_LINK_RE.finditer(get(g["front"], f"desc_{lang}")):
                if m.group(1).rpartition("|")[2].strip().lower() not in note_index:
                    print(f"  警告 grip/{gid}.md：desc_{lang} 的 [[{m.group(1)}]] 找不到對應招式或手勢")
    for tid, t in tricks.items():
        current = split_list(get(t["front"], "category"))
        result = [n for n in current
                  if n not in by_name or (by_name[n], tid) in pairs]
        result += [areas[aid]["tw"] for aid, x in sorted(pairs)
                   if x == tid and areas[aid]["tw"] not in result]
        check_videos(tid, t["front"])
        check_note_links(tid, t["front"], note_index)
        if not any(get(t["front"], k) for k in ("tw", "jp", "en")):
            print(f"  警告 {tid}.md：tw／jp／en 全空，至少要填 jp 或 en")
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
    for loc in sorted(set(locs.values())):
        (KENTEI / loc).mkdir(parents=True, exist_ok=True)
        (IMAGES / "kentei" / loc).mkdir(parents=True, exist_ok=True)

    def kentei_locs(tid):
        """這招出現在哪些檢定資料夾：先依 md 的順序，再補只在資料夾裡的"""
        have = {l for l, t in kpairs if t == tid}
        return [l for l in loc_order if l in have] + sorted(have - set(loc_order))

    for tid, t in tricks.items():
        folder = first_area(tid)
        if not folder:
            folder = next((first_area(base) for base, children in kids.items()
                           if tid in children and base in tricks and first_area(base)), None)
        home = TRICKS / (folder or "other")
        if not folder:
            # 沒有類型：放第一個出現的檢定資料夾（本檔已在其中之一就不動）；都沒有（檢定專用招被清掉）放 other
            mine = kentei_locs(tid)
            here = kentei_loc(t["path"], locs)
            if mine:
                home = KENTEI / (here if here in mine else mine[0])
        target = home / f"{tid}.md"
        if t["path"] != target:
            target.parent.mkdir(exist_ok=True)
            t["path"].replace(target)
            t["path"] = target
            print(f"  移到 {target.relative_to(ROOT).as_posix()}")

    # 圖片跟著本檔放同名資料夾（不做副本）
    for img in sorted(IMAGES.rglob("*")):
        if img.suffix.lower() not in (".svg", ".png") or img.stem not in tricks:
            continue
        target = IMAGES / rel_dir(tricks[img.stem]["path"]) / img.name
        if img == target:
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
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
        wanted_copies |= {KENTEI / loc / f"_{tid}.md" for loc in kentei_locs(tid)
                          if KENTEI / loc != t["path"].parent}
        for p in set(copies.get(tid, [])) - wanted_copies:
            p.unlink()
            print(f"  刪除 {p.relative_to(ROOT).as_posix()}")
        for p in sorted(wanted_copies):
            write(p, text)

    def label(tid, fallback=False):
        """區域檔只放 tw；檢定格子用第一個非空名稱（tw → jp → en）"""
        keys = ("tw", "jp", "en") if fallback else ("tw",)
        name = next((get(tricks[tid]["front"], k) for k in keys
                     if tid in tricks and get(tricks[tid]["front"], k)), "")
        return f"{tid} {name}".rstrip()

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

    # 7. 寫回檢定檔：格子正規化成「id 名稱」；沒有了的清空；資料夾裡有、格子沒有的補進第一個空格
    def clear_or_label(rec, loc):
        tid = rec["tid"]
        rec["text"] = label(tid, True) if (loc, tid) in kpairs else ""

    for sec in kt["sections"]:
        for rec in sec["slots"]:
            if "tid" in rec:
                clear_or_label(rec, sec["loc"])
                if not rec["text"]:
                    print(f"  清空 {KENTEI_FILES[sec['file']].name} 的 {sec['loc']} 第 {rec['no']} 格（{rec['tid']}）")
    for loc, tid in sorted(kpairs):
        if (loc, tid) in slots_of:
            continue
        cands = [s for s in kt["sections"] if s["loc"] == loc]
        if not cands:  # 級別底下完全沒有區段：補一個沒有標題的
            lv = next(l for l in kt["levels"] if l["folder"] == loc.split("/")[0])
            cands = [{"rec": None, "level": lv, "label": "", "slots": [], "loc": loc,
                      "file": next(i for i, f in enumerate(kt["files"]) if lv["rec"] in f["recs"])}]
            lv["sections"].append(cands[0])
            kt["sections"].append(cands[0])
        spot = next(((sec, r) for sec in cands for r in sec["slots"] if not r["text"]), None)
        fname = KENTEI_FILES[cands[0]["file"]].name
        if spot:
            spot[1]["text"] = label(tid, True)
            spot[1]["tid"] = tid
            print(f"  {tid} 補進 {fname} 的 {loc} 第 {spot[1]['no']} 格")
            continue
        sec = cands[0]
        nums = [int(r["no"]) for r in sec["slots"]]
        recs = kt["files"][sec["file"]]["recs"]
        anchor = sec["slots"][-1] if sec["slots"] else (sec["rec"] or sec["level"]["rec"])
        depth = sec["slots"][0]["depth"] if sec["slots"] else (3 if sec["rec"] else 2)
        new = {"kind": "slot", "raw": None, "depth": depth, "no": f"{max(nums, default=0) + 1:02d}",
               "text": label(tid, True), "orig": None, "section": sec, "tid": tid}
        recs.insert(next(i for i, r in enumerate(recs) if r is anchor) + 1, new)
        sec["slots"].append(new)
        print(f"  {tid} 補進 {fname} 的 {loc} 新增的第 {new['no']} 格")
    for kfile in kt["files"]:
        write(kfile["path"], render_kentei(kfile))
    for fname, names_ in kwarn.items():
        print(f"  警告 {fname}：還沒有招式檔的名稱：" + "、".join(names_))

    state = {"pairs": sorted(map(list, pairs)),
             "kentei": sorted(map(list, kpairs)),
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
    return {p: p.stat().st_mtime_ns for d in (AREAS, TRICKS, IMAGES, KENTEI, GRIPS)
            for p in d.rglob("*") if p.is_file()}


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
