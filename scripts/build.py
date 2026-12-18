"""把 data/ 的 md 轉成網站用的 web/data.js，並複製招式圖到 web/img/。"""
import json
import shutil
import sys

import exams
import sync

WEB = sync.ROOT / "web"


def build():
    areas, tricks = sync.load()

    images = {}
    # 不整個刪掉資料夾再重建（OneDrive 等程式鎖住資料夾時會失敗），只清掉裡面的舊檔
    (WEB / "img").mkdir(parents=True, exist_ok=True)
    for old in (WEB / "img").iterdir():
        try:
            old.unlink()
        except OSError:
            pass
    for p in sorted(sync.IMAGES.rglob("*")):
        if p.suffix.lower() in (".svg", ".png") and p.stem in tricks:
            shutil.copyfile(p, WEB / "img" / p.name)
            images[p.stem] = f"img/{p.name}"

    out_tricks = {}
    for tid, t in tricks.items():
        front = t["front"]
        item = {k: sync.get(front, k) for k in ("tw", "jp", "en", "cn", "hk")}
        item["alias"] = sync.split_list(sync.get(front, "alias"))
        item["tags"] = sync.split_list(sync.get(front, "tags"))
        item["note"] = sync.get(front, "note")
        item["videos"] = []
        for n in range(1, 5):
            title, _, url = (s.strip() for s in sync.get(front, f"video{n}").partition("|"))
            ok = url.startswith(("http://", "https://"))
            item["videos"].append({"title": title, "url": url} if ok else None)
        item["image"] = images.get(tid)
        item["ext"] = []
        out_tricks[tid] = item

    out_areas = {}
    for aid, a in areas.items():
        sections = {hold: [] for hold in sync.HOLDS}
        for tid, found in a["entries"].items():
            if tid in out_tricks:
                hold = found[0] or sync.get(tricks[tid]["front"], "hold") or "ken"
                sections[hold].append(tid)
        for base, children in a["kids"].items():
            for child in children:
                if base in out_tricks and child in out_tricks and child not in out_tricks[base]["ext"]:
                    out_tricks[base]["ext"].append(child)
        out_areas[aid] = {**{k: sync.get(a["front"], k) for k in ("tw", "jp", "en")},
                          "sections": sections}

    data = json.dumps({"areas": out_areas, "tricks": out_tricks,
                       "exams": exams.parse(tricks)},
                      ensure_ascii=False, indent=1)
    (WEB / "data.js").write_text(f"window.KTAP = {data};\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        build()
    except sync.DataError as e:
        print(f"網站資料未更新：{e}")
        sys.exit(1)
