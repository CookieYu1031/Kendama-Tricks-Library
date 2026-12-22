/* 1×2 連結磚（設定頁、關於頁、參考資料頁、團練頁共用）與「參考資料」「臺灣劍玉團練」兩頁。 */
(() => {
  const { esc } = App.util;
  const IDX = { zh: 0, ja: 1, en: 2 };
  const pick = (t) => (Array.isArray(t) ? t[IDX[App.prefs.data.lang] || 0] : t) || "";

  // 磚：href＝外部連結（新分頁，右上小箭頭）；go＝站內頁面（data-go）
  function tile({ title, sub, href, go }) {
    const inner = `<h3>${esc(title)}</h3>${href ? `<span class="arrow">${App.icons.arrow}</span>` : ""}${sub ? `<p>${esc(sub)}</p>` : ""}`;
    return href
      ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="panel link fixfit w-1x2">${inner}</a>`
      : `<a class="panel link fixfit w-1x2" data-go="${esc(go)}">${inner}</a>`;
  }

  function refs() {
    const en = App.prefs.data.lang === "en";
    const list = App.config.refs || [];
    const html = list.length
      ? `<div class="widgets">${list.map((r) => tile({ title: pick(r.title), sub: pick(r.sub), href: en && r.en ? r.en : r.url })).join("")}</div>`
      : `<p class="empty">${esc(App.i18n.tr("empty"))}</p>`;
    return { key: "refs", title: App.i18n.tr("pageRefs"), html };
  }

  // 社群：每筆一列 1×4，名稱靠左、連結圖示靠右（可多個）；資料寫在 config.js 的 clubs
  function club() {
    const all = App.config.clubs || [];
    const row = (c) => `<div class="panel row fixfit w-1x4"><h3>${esc(pick(c.name))}</h3><span class="icons">` +
      (c.links || []).map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(l.type)}">${l.type === "ig" ? App.icons.instagram : App.icons.link}</a>`).join("") + "</span></div>";
    const html = all.length ? `<div class="widgets">${all.map(row).join("")}</div>` : `<p class="empty">${esc(App.i18n.tr("empty"))}</p>`;
    return { key: "club", title: App.i18n.tr("pageClub"), html };
  }

  App.views.tile = tile;
  App.views.refs = refs;
  App.views.club = club;
})();
