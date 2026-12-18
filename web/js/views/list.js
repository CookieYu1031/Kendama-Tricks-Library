/* 清單頁：某個部位／標籤底下的招式卡片格線（也提供共用的招式卡片）。 */
(() => {
  const { esc } = App.util;

  /* 招式卡片：有圖才輸出 img。前 12 張（第一屏）立即載入、換頁前先解碼好；其餘捲到附近才載入，載好後淡入 */
  function card(id, i) {
    const t = window.KTAP.tricks[id];
    if (!t) return "";
    const lazy = i >= 12 ? ' loading="lazy"' : "";
    const img = t.image ? `<img src="${esc(t.image)}" class="fade" alt="" decoding="async"${lazy}>` : "";
    return `<a class="card w-2x2 press" data-go="trick:${esc(id)}">${img}<b>${esc(App.i18n.trickName(t))}</b></a>`;
  }
  /* 每 30 張切成一個 .widgets（content-visibility:auto 讓畫面外的區塊跳過排版）；
     card 的第二個參數用整段的序號，懶載入判斷才不會受分塊影響；相鄰區塊的間距由 settings.css 的 .widgets + .widgets 補成與卡片間距相同 */
  const CHUNK = 30;
  const grid = (ids) => {
    const out = [];
    for (let s = 0; s < ids.length; s += CHUNK) {
      let h = "";
      for (let i = s, e = Math.min(s + CHUNK, ids.length); i < e; i++) h += card(ids[i], i);
      out.push(`<div class="widgets">${h}</div>`);
    }
    return out.join("");
  };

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
