/* 設定頁：語言、慣用手、加入主畫面說明、合作與作者資訊。 */
(() => {
  const { esc } = App.util;

  function settings() {
    const tr = App.i18n.tr;
    const d = App.prefs.data;
    const cfg = App.config;
    const btn = (set, label, on) => `<button data-set="${set}" aria-pressed="${on ? "true" : "false"}">${esc(label)}</button>`;
    const br = (s) => esc(s).replace(/\n/g, "<br>");
    const langs = [["zh", "中文"], ["ja", "日本語"], ["en", "English"]];

    const langSeg = `<div class="seg" role="group">${langs.map(([v, n]) => btn("lang:" + v, n, d.lang === v)).join("")}</div>`;
    const handSeg = `<div class="seg" role="group">${btn("mirror:true", tr("lefty"), !!d.mirror)}${btn("mirror:false", tr("righty"), !d.mirror)}</div>`;
    const install = `<div class="panel install w-2x4"><h3>${esc(tr("installTitle"))}</h3><span class="plus">${App.icons.plus}</span><p>${br(tr("installBody"))}</p></div>`;

    const kurl = cfg.kendama101 && cfg.kendama101.url;
    const collabInner = `<h3>${esc(tr("collabTitle"))}</h3>${kurl ? `<span class="arrow">${App.icons.arrow}</span>` : ""}<p>${br(tr("collabBody"))}</p>`;
    const collab = kurl
      ? `<a href="${esc(kurl)}" target="_blank" rel="noopener noreferrer" class="panel collab w-2x4">${collabInner}</a>`
      : `<div class="panel collab w-2x4">${collabInner}</div>`;

    const au = cfg.author || {};
    const avatar = au.avatar ? `<img src="${esc(au.avatar)}" alt="">` : App.icons.person;
    const auInner = `<p>${esc(tr("author"))}<br>${esc(au.handle || "")}</p>`;
    const auPanel = au.url
      ? `<a href="${esc(au.url)}" target="_blank" rel="noopener noreferrer" class="panel w-1x3">${auInner}</a>`
      : `<div class="panel w-1x3">${auInner}</div>`;
    const author = `<div class="author widgets"><div class="avatar w-1x1">${avatar}</div>${auPanel}</div>`;

    return { key: "settings", title: tr("pageSettings"), html: langSeg + handSeg + `<div class="widgets">${install}${collab}</div>` + author };
  }

  App.views.settings = settings;
})();
