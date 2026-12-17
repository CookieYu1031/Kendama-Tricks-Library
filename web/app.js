(() => {
  const { areas, tricks } = window.KTAP;
  const app = document.getElementById("app");
  const HOLDS = { ken: "持劍", tama: "持球", string: "持線" };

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
    "stilt-01-wing_stilt": "#d8875f",
    "stilt-02-upper_rim_of_cup": "#93b376",
    "stilt-03-lower_rim_of_cup": "#739fc9",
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
  const backButton = `<button class="round glass" data-back aria-label="返回">${icons.back}</button>`;

  const picture = (t) => t.image
    ? `<img src="${esc(t.image)}" alt="" loading="lazy">`
    : `<span class="noimg">待繪</span>`;
  const card = (tid, from) => {
    const t = tricks[tid];
    return `<a class="card press" href="#/trick/${tid}/${encodeURIComponent(from || "")}">${picture(t)}<b>${esc(t.tw || t.en)}</b></a>`;
  };

  /* 部位圖的 viewBox 與按鈕位置（沿用手機示意圖座標） */
  const VIEW = { y: 155, w: 457, h: 625 };
  const PILLS = [
    ["ken-01-tip", 281, 235], ["ken-02-Spike", 281, 275],
    ["stilt-02-upper_rim_of_cup", 384, 235], ["cup-01-big_small_cup", 383, 275],
    ["stilt-03-lower_rim_of_cup", 383, 316], ["string", 383, 440],
    ["tama-01-tama_surface", 383, 480], ["tama-02-no_hole", 383, 520],
    ["ken-03-joint", 78, 520], ["ken-04-body", 78, 561],
    ["stilt-01-wing_stilt", 76, 756], ["cup-02-base_cup", 177, 756],
    ["tama-03-hole", 282, 756], ["tama-04-bevel", 384, 756],
  ];

  function diagram() {
    const shapes = window.kendama({
      color: (id) => (id ? color(id) : WOOD),
      wrap: (id, shape) => hasTricks(id) ? `<a class="part" href="${tagHref(id)}" tabindex="-1">${shape}</a>` : shape,
    });
    const pills = PILLS.filter(([id]) => areas[id]).map(([id, x, y]) => {
      const style = `--tint:${color(id)};left:${(x / VIEW.w * 100).toFixed(2)}%;top:${((y - VIEW.y) / VIEW.h * 100).toFixed(2)}%`;
      const inner = `<i></i>${esc(areas[id].tw)}`;
      return hasTricks(id)
        ? `<a class="pill glass press" style="${style}" href="${tagHref(id)}">${inner}</a>`
        : `<span class="pill glass off" style="${style}">${inner}</span>`;
    }).join("");
    return `<div class="stage">
      <p class="hint">點擊部位／標籤查詢招式</p>
      <svg class="diagram" viewBox="0 ${VIEW.y} ${VIEW.w} ${VIEW.h}" role="img" aria-label="劍玉部位圖">
        <g transform="translate(58 213) scale(.508)">${shapes}</g>
      </svg>
      ${pills}
    </div>`;
  }

  function home() {
    const types = Object.keys(areas).filter((id) => id.startsWith("type-")).map((id) =>
      `<a class="chip glass press ${hasTricks(id) ? "" : "off"}" href="${tagHref(id)}">${esc(areas[id].tw)}</a>`).join("");
    /* 搜尋、檢定、初學、設定尚未實作，先變暗 */
    return header("KTAP", "", `<button class="round glass off" aria-label="搜尋（尚未開放）">${icons.search}</button>`) +
      `<main class="home">${diagram()}${types ? `<div class="types">${types}</div>` : ""}</main>` +
      `<nav class="bar glass"><span>檢</span><span>初</span><span>${icons.gear}</span></nav>`;
  }

  function list(id) {
    const a = areas[id];
    const sections = Object.entries(HOLDS)
      .filter(([hold]) => a.sections[hold].length)
      .map(([hold, title]) => `<h2>${title}</h2><div class="grid">${a.sections[hold].map((t) => card(t, id)).join("")}</div>`)
      .join("");
    return header(a.tw, color(id), backButton) +
      `<main>${sections || '<p class="empty">尚未收錄</p>'}</main>`;
  }

  function detail(tid, from) {
    const t = tricks[tid];
    const area = areas[from] ? from : areaOf(tid);
    const names = [["TW", t.tw], ["JP", t.jp], ["EN", t.en]].map(([lang, name]) =>
      `<div class="name"><span>${lang}</span><strong>${esc(name || "—")}</strong></div>`).join("");
    const videos = t.videos.map((v) => v
      ? `<a class="video glass press" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${esc(v.title || "影片")}</a>`
      : `<span class="video glass off">影片</span>`).join("");
    const tags = t.tags.map((tag) => `<span class="chip glass">${esc(tag)}</span>`).join("");
    const ext = t.ext.map((id) => card(id, area)).join("");
    return header(area ? areas[area].tw : "KTAP", area ? color(area) : "", backButton) +
      `<main><div class="names glass">${names}</div><div class="media"><div class="hero glass">${picture(t)}</div>${videos}</div>` +
      (tags ? `<div class="tags">${tags}</div>` : "") +
      (ext ? `<h2>延伸招式</h2><div class="grid">${ext}</div>` : "") +
      `</main>`;
  }

  /* 網址格式：#/ 首頁、#/tag/<類型id> 清單、#/trick/<招式id>/<來源類型id> 詳情 */
  function view() {
    const [, page, a, b] = location.hash.split("/").map(decodeURIComponent);
    if (page === "tag" && areas[a]) return list(a);
    if (page === "trick" && tricks[a]) return detail(a, b);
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
  render();
})();
