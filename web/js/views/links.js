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

  // 團練：依地區分段，只顯示有資料的地區；資料寫在 config.js 的 clubs（region、name、sub、url）
  const REGIONS = [["north", "regNorth"], ["central", "regCentral"], ["south", "regSouth"], ["east", "regEast"], ["island", "regIsland"]];
  function club() {
    const all = App.config.clubs || [];
    const body = REGIONS.map(([id, key]) => {
      const list = all.filter((c) => c.region === id);
      if (!list.length) return "";
      return `<h4 class="cap desc">${esc(App.i18n.tr(key))}</h4><div class="widgets">` +
        list.map((c) => tile({ title: pick(c.name), sub: pick(c.sub), href: c.url })).join("") + "</div>";
    }).filter(Boolean).join('<hr class="rule">');
    const html = body || `<p class="empty">${esc(App.i18n.tr("clubEmpty"))}</p>`;
    return { key: "club", title: App.i18n.tr("pageClub"), html };
  }

  App.views.tile = tile;
  App.views.refs = refs;
  App.views.club = club;
})();
