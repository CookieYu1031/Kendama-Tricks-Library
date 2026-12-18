/* 清單頁：某個部位／標籤底下的招式卡片格線（也提供共用的招式卡片）。 */
(() => {
  const { esc } = App.util;

  /* 招式卡片：有圖才輸出 img */
  function card(id) {
    const t = window.KTAP.tricks[id];
    if (!t) return "";
    const img = t.image ? `<img src="${esc(t.image)}" alt="" loading="lazy">` : "";
    return `<a class="card w-2x2 press" data-go="trick:${esc(id)}">${img}<b>${esc(App.i18n.trickName(t))}</b></a>`;
  }
  const grid = (ids) => `<div class="widgets">${ids.map(card).join("")}</div>`;

  /* 依 ken、tama、string 分段，有招式的段落各一格線 */
  function list(areaId) {
    const a = window.KTAP.areas[areaId];
    const title = a ? App.i18n.areaName(a) : "";
    const secs = a ? ["ken", "tama", "string"].map((k) => (a.sections && a.sections[k]) || []).filter((s) => s.length) : [];
    const hint = `<p class="hint desc">${esc(App.i18n.tr("hintList"))}</p>`;
    const html = secs.length
      ? hint + secs.map(grid).join('<hr class="rule">')
      : `<p class="empty">${esc(App.i18n.tr("empty"))}</p>`;
    return { key: "tag:" + areaId, title, html };
  }

  list.card = card;
  list.grid = grid;
  App.views.list = list;
})();
