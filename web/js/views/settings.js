/* 設定頁：語言、慣用手、加入主畫面說明、合作與作者資訊。 */
(() => {
  const { esc } = App.util;

  function settings() {
    const tr = App.i18n.tr;
    const d = App.prefs.data;
    const cfg = App.config;
    const btn = (set, label, on) => `<button data-set="${set}" aria-pressed="${on ? "true" : "false"}">${esc(label)}</button>`;
    const br = (s) => esc(s).replace(/\n/g, "<br>");
    const lines = (s) => s.split("\n").map((l) => `<span class="ln">${esc(l)}</span>`).join("");
    const langs = [["zh", "中文"], ["ja", "日本語"], ["en", "English"]];

    const cap = (k) => `<h4 class="cap desc">${esc(tr(k))}</h4>`;
    const langSeg = cap("lblLang") + `<div class="seg" role="group">${langs.map(([v, n]) => btn("lang:" + v, n, d.lang === v)).join("")}</div>`;
    const handSeg = cap("lblHand") + `<div class="seg" role="group">${btn("mirror:true", tr("lefty"), !!d.mirror)}${btn("mirror:false", tr("righty"), !d.mirror)}</div>`;
    const textSeg = cap("lblText") + `<div class="seg" role="group">${btn("text:full", tr("textFull"), d.text !== "less")}${btn("text:less", tr("textLess"), d.text === "less")}</div>`;
    // 只在觸控為主的手機／平板顯示（桌面有精準指標且可 hover，一律不顯示）；已是獨立視窗也不顯示；否則點擊會呼叫安裝（Chrome）或分享頁（Safari，可從中選「加入主畫面」）
    const standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
    const desktop = !!window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const install = (standalone || desktop) ? "" : `<button type="button" class="panel install w-2x4" data-install><h3>${esc(tr("installTitle"))}</h3><span class="plus">${App.icons.plus}</span><p>${lines(tr("installBody"))}</p></button>`;

    const kurl = cfg.kendama101 && cfg.kendama101.url;
    const collabInner = `<h3>${esc(tr("collabTitle"))}</h3>${kurl ? `<span class="arrow">${App.icons.arrow}</span>` : ""}<p>${br(tr("collabBody"))}</p>`;
    const collab = kurl
      ? `<a href="${esc(kurl)}" target="_blank" rel="noopener noreferrer" class="panel collab fixfit w-1x4">${collabInner}</a>`
      : `<div class="panel collab fixfit w-1x4">${collabInner}</div>`;

    return { key: "settings", title: tr("pageSettings"), html: langSeg + handSeg + textSeg + (install ? `<div class="widgets">${install}</div>` : "") + `<div class="bottom">${cap("lblBrand")}<div class="widgets">${collab}</div></div>` };
  }

  App.views.settings = settings;
})();
