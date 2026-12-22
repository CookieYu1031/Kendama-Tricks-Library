/* 關於頁（點主頁左上 KTL，在最左側加一欄）：名稱縮寫、簡介、作者欄（緊接在簡介下方）。 */
(() => {
  const { esc } = App.util;

  function about() {
    const tr = App.i18n.tr;
    const cfg = App.config;
    const br = (s) => esc(s).replace(/\n/g, "<br>");
    const au = cfg.author || {};
    const avatar = au.avatar ? `<img src="${esc(au.avatar)}" alt="">` : App.icons.person;
    const auInner = `<p>${esc(tr("author"))}<br>${esc(au.handle || "")}</p>`;
    const auPanel = au.url
      ? `<a href="${esc(au.url)}" target="_blank" rel="noopener noreferrer" class="panel fixfit w-1x3">${auInner}</a>`
      : `<div class="panel fixfit w-1x3">${auInner}</div>`;
    const author = `<div class="author widgets"><div class="avatar w-1x1">${avatar}</div>${auPanel}</div>`;

    const name = `<div class="panel fixfit about-name w-2x4"><h3>KTL</h3><p>${br(tr("aboutName"))}</p></div>`;
    const body = br(tr("aboutBody")).replace(/^KTL/, "<b>KTL</b>");
    const intro = `<div class="panel fixfit about-intro w-2x4"><p>${body}</p><p>${br(tr("aboutBody2"))}</p></div>`;
    const brands = (cfg.brands || []).map((b) => App.views.tile({ title: b.name, href: b.url })).join("");
    const bottom = brands ? `<div class="bottom"><h4 class="cap desc">${esc(tr("lblBrand"))}</h4><div class="widgets">${brands}</div></div>` : "";
    return { key: "about", title: tr("pageAbout"), html: `<div class="widgets">${name}${intro}</div>` + author + bottom };
  }

  App.views.about = about;
})();
