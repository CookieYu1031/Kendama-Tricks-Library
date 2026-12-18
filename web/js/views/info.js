/* 其他資料頁：目前尚未收錄內容。 */
(() => {
  App.views.info = () => ({
    key: "info",
    title: App.i18n.tr("pageInfo"),
    html: `<p class="empty">${App.util.esc(App.i18n.tr("empty"))}</p>`,
  });
})();
