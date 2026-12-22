/* 招式詳情頁：三語名稱、圖片、四個影片格、標籤與備註、延伸招。 */
(() => {
  const { esc, pick } = App.util;

  function detail(id) {
    const t = window.KTAP.tricks[id];
    const title = App.i18n.tr("pageDetail");
    if (!t) return { key: "trick:" + id, title, html: `<p class="empty">${esc(App.i18n.tr("empty"))}</p>` };

    const ORDER = { zh: ["TW", "JP", "EN"], ja: ["JP", "TW", "EN"], en: ["EN", "JP", "TW"] }[App.prefs.data.lang] || ["TW", "JP", "EN"];
    const val = { TW: t.tw, JP: t.jp, EN: t.en };
    const names = ORDER.map((l) => [l, val[l]])
      .map(([l, v]) => `<div class="name"><span>${l}</span><strong>${esc(pick(v))}</strong></div>`).join("");

    const hero = t.image ? `<img src="${esc(t.image)}" class="fade" alt="" decoding="async">` : "";
    const vids = [];
    for (let i = 0; i < 4; i++) {
      const v = (t.videos || [])[i];
      if (v && v.url) {
        const vt = ((v.title || {})[{ zh: "tw", ja: "jp", en: "en" }[App.prefs.data.lang] || "tw"] || "").trim(); // 標題只顯示目前語言自己的，缺就只有圖示
        const label = vt ? `<span>${esc(vt)}</span>` : "";
        vids.push(`<button type="button" class="video w-1x1 press" data-play="${esc(v.url)}">${App.icons.platform(v.url)}${label}</button>`);
      } else vids.push('<span class="video empty w-1x1"></span>');
    }

    const tags = (t.tags || []).filter(Boolean);
    const tagHtml = tags.length
      ? `<div class="tags">${tags.map((g) => `<span class="tag">#${esc(String(g).replace(/^#/, ""))}</span>`).join("")}</div>` : "";
    const nt = t.note || {};
    const noteText = (nt[{ zh: "tw", ja: "jp", en: "en" }[App.prefs.data.lang] || "tw"] || "").trim(); // 備註只顯示該語言自己的（有些備註本來就只給某個語言），缺就不顯示
    const noteHtml = noteText ? `<p class="note-text">${App.model.linkNote(noteText, esc)}</p>` : "";
    const meta = tagHtml || noteHtml ? `<div class="meta w-1x4">${tagHtml}${noteHtml}</div>` : "";

    const ext = (t.ext || []).filter((e) => window.KTAP.tricks[e]);
    const extHtml = ext.length ? `<hr class="rule"><h4 class="cap desc sec">${esc(App.i18n.tr("extTitle"))}</h4><div class="widgets">${ext.map(App.views.list.card).join("")}</div>` : "";

    const html = `<div class="widgets"><div class="names w-2x4">${names}</div>` +
      `<div class="hero w-2x2">${hero}</div>${vids.join("")}${meta}</div>` + extHtml;
    return { key: "trick:" + id, title, html };
  }

  App.views.detail = detail;
})();
