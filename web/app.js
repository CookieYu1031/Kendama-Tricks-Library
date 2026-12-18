(() => {
  const { areas, tricks } = window.KTAP;
  const app = document.getElementById("app");
  const HOLDS = ["ken", "tama", "string"];

  /* ── 設定：存在瀏覽器裡，預設深色、中文、淡色 ── */
  const STORE = "ktap-settings";
  const settings = { theme: "dark", lang: "zh", mirror: false, vivid: false };
  try { Object.assign(settings, JSON.parse(localStorage.getItem(STORE))); } catch { /* 私密瀏覽等情況沿用預設 */ }

  const TEXT = {
    zh: { ken: "持劍", tama: "持球", string: "持線", hint: "點擊部位／標籤查詢招式", ext: "延伸招式", note: "備註：", video: "影片",
          empty: "尚未收錄", exam: "檢", start: "初", settings: "設定", back: "返回", search: "搜尋（尚未開放）",
          theme: "主題", dark: "深色", light: "淺色", lang: "語言", vivid: "顏色增強", mirror: "左右鏡像",
          mirrorNote: "招式圖左右翻轉，給左手持劍的人。部位圖不翻轉。" },
    ja: { ken: "けん持ち", tama: "玉持ち", string: "糸持ち", hint: "部位・タグから技を検索", ext: "派生技", note: "メモ：", video: "動画",
          empty: "未収録", exam: "検定", start: "初級", settings: "設定", back: "戻る", search: "検索（準備中）",
          theme: "テーマ", dark: "ダーク", light: "ライト", lang: "言語", vivid: "色を濃く", mirror: "左右反転",
          mirrorNote: "技のイラストを左右反転します（左利き向け）。部位図は反転しません。" },
    en: { ken: "Ken grip", tama: "Tama grip", string: "String grip", hint: "Tap a part or tag to find tricks", ext: "Variations", note: "Notes:", video: "Video",
          empty: "Nothing yet", exam: "Exam", start: "Start", settings: "Settings", back: "Back", search: "Search (coming soon)",
          theme: "Theme", dark: "Dark", light: "Light", lang: "Language", vivid: "Vivid colors", mirror: "Mirror",
          mirrorNote: "Flips trick pictures for left-handed players. The part diagram is not flipped." },
  };
  const tr = (key) => TEXT[settings.lang][key];
  /* 缺值順序：中文先退回台灣名再退英文；日文先退英文 */
  const pick = (...names) => names.find(Boolean) || "—";
  const trickName = (t) => settings.lang === "ja" ? pick(t.jp, t.en, t.tw)
    : settings.lang === "en" ? pick(t.en, t.tw, t.jp)
    : pick(t.tw, t.en);
  const areaName = (a) => settings.lang === "ja" ? pick(a.jp, a.en, a.tw)
    : settings.lang === "en" ? pick(a.en, a.tw) : pick(a.tw, a.en);

  function applySettings() {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.dataset.mirror = settings.mirror ? "on" : "off";
    root.dataset.vivid = settings.vivid ? "on" : "off";
    root.lang = { zh: "zh-Hant", ja: "ja", en: "en" }[settings.lang];
    document.querySelector('meta[name="theme-color"]').content = settings.theme === "dark" ? "#1b2a37" : "#d6dee6";
  }

  /* 色票：木色為底，各部位用低彩度的寶石色區分 */
  const WOOD = "#efdcb9";
  const GRAY = "#98a1ae";
  const COLORS = {
    "ken-01-tip": "#6fbfae",
    "ken-02-Spike": "#9d93d4",
    "ken-03-joint": GRAY,
    "ken-04-body": "#c39bcb",
    "cup-01-big_small_cup": "#e5b454",
    "cup-02-base_cup": "#e5b454",
    "stall-01-wing_stilt": "#d8875f",
    "stall-02-upper_rim_of_cup": "#93b376",
    "stall-03-lower_rim_of_cup": "#739fc9",
    "string": GRAY,
    "tama-01-tama_surface": "#c9545c",
    "tama-02-no_hole": GRAY,
    "tama-03-hole": "#f1c6c0",
    "tama-04-bevel": "#a97bb5",
  };
  const color = (id) => COLORS[id] || GRAY;

  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const listOf = (id) => Object.values(areas[id].sections).flat();
  const hasTricks = (id) => Boolean(areas[id]) && listOf(id).length > 0;
  const areaOf = (tid) => Object.keys(areas).find((id) => listOf(id).includes(tid));
  const tagHref = (id) => `#/tag/${encodeURIComponent(id)}`;

  const line = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const icons = {
    search: line('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    back: line('<path d="M14.5 5l-7 7 7 7"/>', 2.4),
    gear: line('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.5-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4L9.600 5a7.6 7.6 0 0 0-2.6 1.500l-2.4-1-2 3.500 2 1.500a7.6 7.6 0 0 0 0 3l-2 1.500 2 3.500 2.4-1a7.6 7.6 0 0 0 2.6 1.500l.4 2.500h4l.4-2.500a7.6 7.6 0 0 0 2.6-1.500l2.400 1 2-3.500z"/>', 1.700),
  };

  const header = (title, tint, right) =>
    `<header><a class="title glass ${tint ? "tinted" : ""}" href="#/" data-pop ${tint ? `style="--tint:${tint}"` : ""}>${esc(title)}</a>${right}</header>`;
  const backButton = () => `<button class="round glass" data-back aria-label="${tr("back")}">${icons.back}</button>`;

  /* 還沒有圖就留白 */
  const picture = (t) => t.image ? `<img src="${esc(t.image)}" alt="" loading="lazy">` : "";
  const card = (tid, from) => {
    const t = tricks[tid];
    return `<a class="card press" href="#/trick/${tid}/${encodeURIComponent(from || "")}">${picture(t)}<b>${esc(trickName(t))}</b></a>`;
  };

  /* 部位圖的 viewBox 與按鈕位置（沿用手機示意圖座標） */
  const VIEW = { y: 155, w: 457, h: 625 };
  const PILLS = [
    ["ken-01-tip", 281, 235], ["ken-02-Spike", 281, 275],
    ["stall-02-upper_rim_of_cup", 384, 235], ["cup-01-big_small_cup", 383, 275],
    ["stall-03-lower_rim_of_cup", 383, 316], ["string", 383, 440],
    ["tama-01-tama_surface", 383, 480], ["tama-02-no_hole", 383, 520],
    ["ken-03-joint", 78, 520], ["ken-04-body", 78, 561],
    ["stall-01-wing_stilt", 76, 756], ["cup-02-base_cup", 177, 756],
    ["tama-03-hole", 282, 756], ["tama-04-bevel", 384, 756],
  ];

  function diagram() {
    const shapes = window.kendama({
      color: (id) => (id ? color(id) : WOOD),
      wrap: (id, shape) => hasTricks(id) ? `<a class="part" href="${tagHref(id)}" tabindex="-1">${shape}</a>` : shape,
    });
    const pills = PILLS.filter(([id]) => areas[id]).map(([id, x, y]) => {
      const style = `--tint:${color(id)};left:${(x / VIEW.w * 100).toFixed(2)}%;top:${((y - VIEW.y) / VIEW.h * 100).toFixed(2)}%`;
      const inner = `<i></i>${esc(areaName(areas[id]))}`;
      return hasTricks(id)
        ? `<a class="pill glass press" style="${style}" href="${tagHref(id)}">${inner}</a>`
        : `<span class="pill glass off" style="${style}">${inner}</span>`;
    }).join("");
    return `<div class="stage">
      <p class="hint">${tr("hint")}</p>
      <svg class="diagram" viewBox="0 ${VIEW.y} ${VIEW.w} ${VIEW.h}" role="img" aria-label="kendama">
        <g transform="translate(58 213) scale(.508)">${shapes}</g>
      </svg>
      ${pills}
    </div>`;
  }

  function home() {
    const types = Object.keys(areas).filter((id) => id.startsWith("type-")).map((id) =>
      `<a class="chip glass press ${hasTricks(id) ? "" : "off"}" href="${tagHref(id)}">${esc(areaName(areas[id]))}</a>`).join("");
    /* 搜尋、檢定、初學尚未實作，先變暗 */
    return header("KTAP", "", `<button class="round glass off" aria-label="${tr("search")}">${icons.search}</button>`) +
      `<main class="home">${diagram()}${types ? `<div class="types">${types}</div>` : ""}</main>` +
      `<nav class="bar glass"><span>${tr("exam")}</span><span>${tr("start")}</span><a class="press" href="#/settings" aria-label="${tr("settings")}">${icons.gear}</a></nav>`;
  }

  function list(id) {
    const a = areas[id];
    const sections = HOLDS
      .filter((hold) => a.sections[hold].length)
      .map((hold) => `<h2>${tr(hold)}</h2><div class="grid">${a.sections[hold].map((t) => card(t, id)).join("")}</div>`)
      .join("");
    return header(areaName(a), color(id), backButton()) +
      `<main>${sections || `<p class="empty">${tr("empty")}</p>`}</main>`;
  }

  function detail(tid, from) {
    const t = tricks[tid];
    const area = areas[from] ? from : areaOf(tid);
    const names = [["TW", t.tw], ["JP", t.jp], ["EN", t.en]].map(([lang, name]) =>
      `<div class="name"><span>${lang}</span><strong>${esc(name || "—")}</strong></div>`).join("");
    const videos = t.videos.map((v) => v
      ? `<a class="video glass press" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${esc(v.title || tr("video"))}</a>`
      : `<span class="video glass off"></span>`).join("");
    const tags = t.tags.map((tag) => `<span class="chip glass">${esc(tag)}</span>`).join("");
    const ext = t.ext.map((id) => card(id, area)).join("");
    return header(area ? areaName(areas[area]) : "KTAP", area ? color(area) : "", backButton()) +
      `<main><div class="names glass">${names}</div><div class="media"><div class="hero glass">${picture(t)}</div>${videos}</div>` +
      (t.note ? `<div class="memo glass"><span>${tr("note")}</span><p>${esc(t.note)}</p></div>` : "") +
      (tags ? `<div class="tags">${tags}</div>` : "") +
      (ext ? `<h2>${tr("ext")}</h2><div class="grid">${ext}</div>` : "") +
      `</main>`;
  }

  /* 分段選擇器與開關 */
  const segmented = (key, options) => `<div class="seg">${options.map(([value, label]) =>
    `<button data-set="${key}" data-value="${value}" aria-pressed="${settings[key] === value}">${esc(label)}</button>`).join("")}</div>`;

  const toggle = (key) => `<label class="row glass"><span>${tr(key)}</span><input type="checkbox" role="switch" data-toggle="${key}" ${settings[key] ? "checked" : ""}></label>`;

  function settingsPage() {
    return header(tr("settings"), "", backButton()) + `<main>
      <h2>${tr("theme")}</h2>${segmented("theme", [["dark", tr("dark")], ["light", tr("light")]])}
      <h2>${tr("lang")}</h2>${segmented("lang", [["zh", "中文"], ["ja", "日本語"], ["en", "English"]])}
      ${toggle("vivid")}
      ${toggle("mirror")}
      <p class="note">${tr("mirrorNote")}</p>
    </main>`;
  }

  /* 網址格式：#/ 首頁、#/tag/<類型id> 清單、#/trick/<招式id>/<來源類型id> 詳情、#/settings 設定 */
  function view() {
    const [, page, a, b] = location.hash.split("/").map(decodeURIComponent);
    if (page === "tag" && areas[a]) return list(a);
    if (page === "trick" && tricks[a]) return detail(a, b);
    if (page === "settings") return settingsPage();
    return home();
  }

  /* 轉場方向：點連結是 push，按返回鍵是 pop。
     手機滑動返回時系統已有動畫，不再重複播放。 */
  let direction = "";
  let depth = 0;
  const scrolls = [];

  function render() {
    const move = direction;
    direction = "";
    const swap = () => {
      app.innerHTML = view();
      window.scrollTo(0, move === "push" ? 0 : scrolls[depth] || 0);
    };
    if (!move || !document.startViewTransition) return swap();
    document.documentElement.dataset.move = move;
    document.startViewTransition(swap).finished.finally(() => delete document.documentElement.dataset.move);
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-back]")) {
      direction = "pop";
      if (depth > 0) history.back();
      else location.hash = "#/";
      return;
    }
    const link = e.target.closest("a[href^='#']");
    if (link) direction = link.hasAttribute("data-pop") ? "pop" : "push";
  });
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(settings)); } catch { /* 存不了就只在本次生效 */ }
  }
  document.addEventListener("click", (e) => {
    const option = e.target.closest("[data-set]");
    if (!option) return;
    settings[option.dataset.set] = option.dataset.value;
    save();
    const swap = () => { applySettings(); app.innerHTML = view(); };
    if (document.startViewTransition) document.startViewTransition(swap);
    else swap();
  });
  document.addEventListener("change", (e) => {
    const key = e.target.dataset.toggle;
    if (!key) return;
    settings[key] = e.target.checked;
    save();
    applySettings();
  });
  /* 內容比畫面高才可以滑動 */
  const root = document.documentElement;
  const lockScroll = () => root.classList.toggle("noscroll", app.offsetHeight <= window.innerHeight + 1);
  new ResizeObserver(lockScroll).observe(app);
  window.addEventListener("resize", lockScroll);
  /* iOS Safari 不理會 user-scalable=no，另外擋掉縮放手勢 */
  document.addEventListener("gesturestart", (e) => e.preventDefault());
  /* 讓 iOS Safari 套用 :active 按壓回饋 */
  document.addEventListener("touchstart", () => {}, { passive: true });

  /* 記住站內走了幾步與各頁捲動位置；直接開內頁時返回鍵才不會離開網站 */
  history.scrollRestoration = "manual";
  window.addEventListener("scroll", () => { scrolls[depth] = window.scrollY; }, { passive: true });
  window.addEventListener("popstate", (e) => {
    if (e.state) depth = e.state.depth;
    else history.replaceState({ depth: ++depth }, "");
  });
  window.addEventListener("hashchange", render);
  history.replaceState({ depth: 0 }, "");
  applySettings();
  render();
})();
