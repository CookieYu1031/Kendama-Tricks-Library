"""把 data/ 的 md 轉成網站資料，並產生正式上線用的 dist/。

1. web/data.js、web/img/：開發用（直接開 web/index.html 就能看）。
   招式圖轉成寬 640px 的 WebP（需要 Pillow；沒裝時直接複製原圖並提醒）。
2. dist/：正式上線用。CSS、JS（含 data.js）各合併成一支並在檔名加上內容雜湊，
   另產生離線快取用的 sw.js。GitHub Actions 發佈的是 dist/。
"""
import hashlib
import json
import re
import shutil
import sys

import exams
import sync

WEB = sync.ROOT / "web"
DIST = sync.ROOT / "dist"
IMG_W = 640          # 卡片最寬約 210 CSS px，iPhone 3 倍密度 ≈ 630px
IMG_Q = 82
RASTER = (".png", ".jpg", ".jpeg", ".webp")

try:
    from PIL import Image
except ImportError:  # 沒裝 Pillow 時照樣能建置，只是圖片不縮
    Image = None


def short_hash(data):
    return hashlib.md5(data).hexdigest()[:10]


def clear_dir(folder, keep=()):
    """清掉資料夾內不在 keep 裡的檔案（不刪資料夾本身，OneDrive 鎖住資料夾時也能跑）"""
    folder.mkdir(parents=True, exist_ok=True)
    for old in folder.iterdir():
        if old.is_file() and old.name not in keep:
            try:
                old.unlink()
            except OSError:
                pass


def build_images(tricks, grips):
    """回傳 ({招式 id: 網址}, {手勢 id: 網址})；網址帶內容雜湊，圖片更新後瀏覽器一定會重新抓。
    招式圖在 images/<類型>/，手勢圖在 images/grip/（輸出檔名加 grip- 前綴，避免與招式 id 撞名）。"""
    out_dir = WEB / "img"
    plan = {}  # 輸出鍵 → (來源, 輸出檔名)
    for p in sorted(sync.IMAGES.rglob("*")):
        ext = p.suffix.lower()
        if ext not in RASTER + (".svg",):
            continue
        if sync.IMAGES / "grip" in p.parents:
            if p.stem not in grips:
                continue
            key, base = ("grip", p.stem), "grip-" + p.stem
        else:
            if p.stem not in tricks:
                continue
            key, base = ("trick", p.stem), p.stem
        keep_ext = ext == ".svg" or Image is None
        plan[key] = (p, base + (ext if keep_ext else ".webp"))
    if Image is None and any(p.suffix.lower() in RASTER for p, _ in plan.values()):
        print("  提醒：沒有安裝 Pillow，圖片未縮小（pip install pillow）")

    clear_dir(out_dir, keep={name for _, name in plan.values()})
    tr, gr = {}, {}
    for (kind, ident), (src, name) in plan.items():
        dest = out_dir / name
        fresh = dest.exists() and dest.stat().st_mtime >= src.stat().st_mtime
        if not fresh:
            if name.endswith(".webp") and src.suffix.lower() != ".svg":
                with Image.open(src) as im:
                    im = im.convert("RGBA")
                    if im.width > IMG_W:
                        im = im.resize((IMG_W, round(im.height * IMG_W / im.width)), Image.LANCZOS)
                    im.save(dest, "WEBP", quality=IMG_Q, method=6)
            else:
                shutil.copyfile(src, dest)
        (tr if kind == "trick" else gr)[ident] = f"img/{name}?v={short_hash(dest.read_bytes())}"
    return tr, gr


def build_data():
    areas, tricks = sync.load()
    grips = sync.load_grips()
    images, grip_images = build_images(tricks, grips)

    out_tricks = {}
    for tid, t in tricks.items():
        front = t["front"]
        item = {k: sync.get(front, k) for k in ("tw", "jp", "en", "cn", "hk")}
        item["alias"] = sync.split_list(sync.get(front, "alias"))
        item["tags"] = sync.split_list(sync.get(front, "tags"))
        item["note"] = {k: sync.get(front, f"note_{k}") for k in ("tw", "jp", "en")}  # 三語備註（缺的留空）
        item["videos"] = []
        for n in range(1, 5):
            title = sync.video_titles(sync.get(front, f"video{n}_title"))  # {tw, jp, en}
            url = sync.get(front, f"video{n}_link")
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

    out_grips = {}
    for gid, g in sorted(grips.items(), key=lambda kv: (sync.get(kv[1]["front"], "order").zfill(4), kv[0])):
        f = g["front"]
        hold = sync.get(f, "hold")
        out_grips[gid] = {**{k: sync.get(f, k) for k in ("tw", "jp", "en")},
                          "hold": hold if hold in sync.HOLDS else "ken",
                          "desc": {k: sync.get(f, f"desc_{k}") for k in ("tw", "jp", "en")},
                          "image": grip_images.get(gid)}

    data = json.dumps({"areas": out_areas, "tricks": out_tricks, "grips": out_grips,
                       "exams": exams.parse(tricks)},
                      ensure_ascii=False, separators=(",", ":"))
    (WEB / "data.js").write_text(f"window.KTAP = {data};\n", encoding="utf-8", newline="\n")


SW = """// 離線快取（由 scripts/build.py 產生，勿手改）
const V = "ktl-__VERSION__";
const SHELL = __SHELL__;
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== V).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    // 頁面：先走網路（拿到最新版），2.5 秒沒回應或離線就用快取
    e.respondWith(new Promise((resolve) => {
      let done = false;
      const fallback = () => caches.match("index.html").then((r) => { if (!done) { done = true; resolve(r || fetch(req)); } });
      const timer = setTimeout(fallback, 2500);
      fetch(req).then((r) => {
        clearTimeout(timer);
        if (r.ok) { const copy = r.clone(); caches.open(V).then((c) => c.put("index.html", copy)); }
        if (!done) { done = true; resolve(r); }
      }).catch(() => { clearTimeout(timer); fallback(); });
    }));
    return;
  }
  // 其他檔案（檔名或網址都帶版本號）：快取優先，沒有才抓並存起來
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(V).then((c) => c.put(req, copy)); }
    return r;
  })));
});
"""


def bundle():
    """合併 CSS／JS、加上版本號，輸出 dist/"""
    html = (WEB / "index.html").read_text(encoding="utf-8")
    css_tags = re.findall(r'<link rel="stylesheet" href="(css/[^"]+)">', html)
    js_tags = re.findall(r'<script src="([^"]+)"></script>', html)
    css = "\n".join((WEB / f).read_text(encoding="utf-8") for f in css_tags)
    js = "\n;\n".join((WEB / f).read_text(encoding="utf-8") for f in js_tags)
    css_name = f"app.{short_hash(css.encode())}.css"
    js_name = f"app.{short_hash(js.encode())}.js"

    def collapse(text, pattern, tag):
        seen = [False]

        def rep(_):
            if seen[0]:
                return ""
            seen[0] = True
            return tag + "\n"
        return re.sub(pattern, rep, text)

    html = collapse(html, r'<link rel="stylesheet" href="css/[^"]+">\n?', f'<link rel="stylesheet" href="{css_name}">')
    html = collapse(html, r'<script src="[^"]+"></script>\n?', f'<script src="{js_name}"></script>')
    html = html.replace('<html lang="zh-Hant">', '<html lang="zh-Hant" data-sw>', 1)

    clear_dir(DIST)
    for sub in ("assets", "img"):
        target = DIST / sub
        clear_dir(target)
        for f in (WEB / sub).iterdir():
            if f.is_file():
                shutil.copyfile(f, target / f.name)
    (DIST / css_name).write_text(css, encoding="utf-8", newline="\n")
    (DIST / js_name).write_text(js, encoding="utf-8", newline="\n")
    (DIST / "index.html").write_text(html, encoding="utf-8", newline="\n")
    shutil.copyfile(WEB / "manifest.webmanifest", DIST / "manifest.webmanifest")

    shell = ["./", "index.html", css_name, js_name, "manifest.webmanifest"] + \
        [f"assets/{f.name}" for f in sorted((DIST / "assets").iterdir()) if f.name != "og.png"]
    version = short_hash((css_name + js_name + html).encode())
    sw = SW.replace("__VERSION__", version).replace("__SHELL__", json.dumps(shell, ensure_ascii=False))
    (DIST / "sw.js").write_text(sw, encoding="utf-8", newline="\n")


def build():
    build_data()
    bundle()


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        build()
    except sync.DataError as e:
        print(f"網站資料未更新：{e}")
        sys.exit(1)
