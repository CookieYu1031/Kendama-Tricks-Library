(() => {
  const { areas, tricks } = window.KTAP;
  const app = document.getElementById("app");
  const HOLDS = { ken: "持劍", tama: "持球", string: "持線" };

  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const listOf = (id) => Object.values(areas[id].sections).flat();
  const hasTricks = (id) => Boolean(areas[id]) && listOf(id).length > 0;
  const areaOf = (tid) => Object.keys(areas).find((id) => listOf(id).includes(tid));

  const icons = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 4L2 11l8 7v-4.2c5.5 0 9 1.700 11 6.2 0-7-4-11.500-11-12z"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="5" stroke-width="4"/><path stroke-width="4" d="M12 1v4M12 19v4M1 12h4M19 12h4M4.200 4.200L7 7M17 17l2.800 2.800M19.800 4.200L17 7M7 17l-2.800 2.800"/></svg>',
  };

  const header = (title, color, right) =>
    `<header><a class="title ${color ? "colored" : ""}" href="#/" ${color ? `style="background:${color}"` : ""}>${esc(title)}</a>${right}</header>`;
  const backButton = `<button class="round" data-back aria-label="返回">${icons.back}</button>`;

  const picture = (t) => t.image
    ? `<img src="${esc(t.image)}" alt="" loading="lazy">`
    : `<span class="noimg">待繪</span>`;
  const card = (tid, from) => {
    const t = tricks[tid];
    return `<a class="card" href="#/trick/${tid}/${encodeURIComponent(from || "")}">${picture(t)}<b>${esc(t.tw || t.en)}</b></a>`;
  };

  function home() {
    const types = Object.keys(areas).filter((id) => id.startsWith("type-")).map((id) =>
      `<a class="chip ${hasTricks(id) ? "" : "off"}" href="#/tag/${encodeURIComponent(id)}">${esc(areas[id].tw)}</a>`).join("");
    /* 搜尋、檢定、初學、設定尚未實作，先變暗 */
    return header("KTAP", "", `<button class="round off" aria-label="搜尋（尚未開放）">${icons.search}</button>`) +
      `<main class="home">${window.drawDiagram(areas, hasTricks, esc)}${types ? `<div class="types">${types}</div>` : ""}</main>` +
      `<nav class="bar"><span>檢</span><span>初</span><span>${icons.gear}</span></nav>`;
  }

  function list(id) {
    const a = areas[id];
    const sections = Object.entries(HOLDS)
      .filter(([hold]) => a.sections[hold].length)
      .map(([hold, title]) => `<h2>${title}</h2><div class="grid">${a.sections[hold].map((t) => card(t, id)).join("")}</div>`)
      .join("");
    return header(a.tw, window.COLORS[id], backButton) +
      `<main>${sections || '<p class="empty">尚未收錄</p>'}</main>`;
  }

  function detail(tid, from) {
    const t = tricks[tid];
    const area = areas[from] ? from : areaOf(tid);
    const names = [["TW", t.tw], ["JP", t.jp], ["EN", t.en]].map(([lang, name]) =>
      `<div class="name"><span>${lang}</span><strong>${esc(name || "—")}</strong></div>`).join("");
    const videos = t.videos.map((v) => v
      ? `<a class="video" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${esc(v.title || "影片")}</a>`
      : `<span class="video off">影片</span>`).join("");
    const tags = t.tags.map((tag) => `<span class="chip">${esc(tag)}</span>`).join("");
    const ext = t.ext.map((id) => card(id, area)).join("");
    return header(area ? areas[area].tw : "KTAP", area ? window.COLORS[area] : "", backButton) +
      `<main>${names}<div class="media"><div class="hero">${picture(t)}</div>${videos}</div>` +
      (tags ? `<div class="tags">${tags}</div>` : "") +
      (ext ? `<div class="chip label">延伸招式</div><div class="grid">${ext}</div>` : "") +
      `</main>`;
  }

  /* 網址格式：#/ 首頁、#/tag/<類型id> 清單、#/trick/<招式id>/<來源類型id> 詳情 */
  let depth = 0;
  function render() {
    const [, page, a, b] = location.hash.split("/").map(decodeURIComponent);
    if (page === "tag" && areas[a]) app.innerHTML = list(a);
    else if (page === "trick" && tricks[a]) app.innerHTML = detail(a, b);
    else app.innerHTML = home();
    window.scrollTo(0, 0);
  }

  app.addEventListener("click", (e) => {
    if (!e.target.closest("[data-back]")) return;
    if (depth > 0) history.back();
    else location.hash = "#/";
  });
  /* 記住站內走了幾步，直接開內頁時返回鍵才不會離開網站 */
  window.addEventListener("popstate", (e) => { depth = e.state?.depth ?? depth + 1; history.replaceState({ depth }, ""); });
  window.addEventListener("hashchange", render);
  history.replaceState({ depth: 0 }, "");
  render();
})();
