/* 握持手勢：分三段的索引頁，以及單一手勢頁（圖示＋名稱、描述）。 */
(() => {
  const { esc } = App.util;
  const grips = () => window.KTAP.grips || {};
  const LANG_KEY = { zh: "tw", ja: "jp", en: "en" };
  const SECS = [["ken", "secGripKen"], ["tama", "secGripTama"], ["string", "secGripString"]];
  const REF = "https://www.davidrusca.com/static/pdf/KendamaTrickNotation1.2.pdf"; // 參考與改編來源

  // 格子上的短名：中文介面把結尾的「手勢」拿掉（持劍手勢 → 持劍），頁面標題與詳情仍用全名
  function tileName(g) {
    const n = App.i18n.gripName(g);
    return App.prefs.data.lang === "zh" && n === g.tw ? n.replace(/手勢$/, "") : n;
  }

  function index() {
    const all = grips();
    const ids = Object.keys(all);
    const body = SECS.map(([hold, key]) => {
      const list = ids.filter((id) => all[id].hold === hold);
      if (!list.length) return "";
      return `<h4 class="cap desc">${esc(App.i18n.tr(key))}</h4><div class="widgets">` +
        list.map((id) => `<a class="lv w-1x1 press" data-go="grip:${esc(id)}">${esc(tileName(all[id]))}</a>`).join("") + "</div>";
    }).filter(Boolean).join('<hr class="rule">'); // 分段方式與清單頁相同
    const ref = `<a href="${esc(REF)}" target="_blank" rel="noopener noreferrer" class="panel collab fixfit w-1x4">` +
      `<h3>Davidrusca.com</h3><span class="arrow">${App.icons.arrow}</span><p>Trick Notation (v1.2)</p></a>`; // 與設定頁的品牌合作卡同一套樣式
    const html = (body || `<p class="empty">${esc(App.i18n.tr("empty"))}</p>`) + `<div class="bottom"><h4 class="cap desc">${esc(App.i18n.tr("gripRef"))}</h4><div class="widgets">${ref}</div></div>`;
    return { key: "grips", title: App.i18n.tr("pageGrips"), html, cls: "grips" };
  }

  function detail(id) {
    const g = grips()[id];
    if (!g) return { key: "grip:" + id, title: App.i18n.tr("pageGrips"), html: `<p class="empty">${esc(App.i18n.tr("empty"))}</p>` };
    const name = App.i18n.gripName(g);
    const img = g.image ? `<img src="${esc(g.image)}" class="fade" alt="" decoding="async">` : "";
    const text = ((g.desc || {})[LANG_KEY[App.prefs.data.lang] || "tw"] || "").trim(); // 描述只顯示目前語言自己的，缺就留白
    const html = `<div class="widgets"><div class="card w-4x4">${img}<b>${esc(name)}</b></div>` +
      `<div class="gdesc w-2x4"><i>${esc(App.i18n.tr("lblDesc"))}</i><p class="note-text">${App.model.linkNote(text, esc)}</p></div></div>`;
    return { key: "grip:" + id, title: name, html };
  }

  App.views.grip = { index, detail };
})();
