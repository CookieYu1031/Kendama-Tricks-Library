/* 搜尋頁：搜尋列與結果卡片格線。 */
(() => {
  const { esc } = App.util;

  function results(q) {
    if (!(q || "").trim()) return ""; /* 還沒輸入就什麼都不顯示 */
    const ids = App.model.search(q || "");
    return ids.length
      ? `<div class="widgets">${ids.map(App.views.list.card).join("")}</div>`
      : `<p class="empty">${esc(App.i18n.tr("noResult"))}</p>`;
  }

  function render(q) {
    q = q || "";
    const html = `<label class="searchbar">${App.icons.search}<input class="search-input" type="search" ` +
      `placeholder="${esc(App.i18n.tr("searchHint"))}" value="${esc(q)}" autocomplete="off" autocapitalize="off" ` +
      `spellcheck="false" enterkeyhint="search"></label><div class="results">${results(q)}</div>`;
    return { key: "search", title: App.i18n.tr("pageSearch"), html };
  }

  App.views.search = { render, results };
})();
