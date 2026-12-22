/* 首頁：劍玉部位圖、部位標籤膠囊與類型標籤。 */
(() => {
  const { esc } = App.util;
  /* 標籤在「標籤網格」的格位 [欄(1起), 列(1起)]；欄 1~4、列從構思圖 y=174 起每 41u 一列 */
  const SLOTS = {
    "ken-01-tip": [3, 1], "ken-02-Spike": [3, 2], "stall-02-upper_rim_of_cup": [4, 1],
    "cup-01-big_small_cup": [4, 2], "stall-03-lower_rim_of_cup": [4, 3], "string": [4, 6],
    "tama-01-tama_surface": [4, 7], "tama-02-no_hole": [4, 8], "ken-03-joint": [1, 8],
    "ken-04-body": [1, 9], "stall-01-wing_stilt": [1, 14], "cup-02-base_cup": [2, 14],
    "tama-03-hole": [3, 14], "tama-04-bevel": [4, 14],
  };
  const BASE_ROWS = 14; /* 部位標籤佔 14 列，類型標籤接在後面 */

  function home() {
    const areas = window.KTAP.areas;
    const svg = window.kendama({
      color: (id) => (id ? App.colors.of(id) : App.colors.WOOD),
      wrap: (id, shape) => (App.model.hasTricks(id) ? `<a class="part" data-go="tag:${esc(id)}" aria-label="${esc(App.i18n.areaName(areas[id]))}">${shape}</a>` : shape),
    });
    const tag = (cls, id, tint, col, row) => {
      const style = `--tint:${esc(tint)};grid-column:${col};grid-row:${row}`;
      const name = esc(App.i18n.areaName(areas[id]));
      return App.model.hasTricks(id)
        ? `<a class="${cls} press" style="${style}" data-go="tag:${esc(id)}">${name}</a>`
        : `<span class="${cls} off" style="${style}">${name}</span>`;
    };
    const pills = Object.keys(SLOTS).filter((id) => areas[id]).map((id) => {
      const [col, row] = SLOTS[id];
      return tag("pill", id, App.colors.of(id), col, row);
    }).join("");
    const chips = Object.keys(areas).filter((id) => id.startsWith("type-")).map((id, i) =>
      tag("chip", id, App.colors.of(id), (i % 4) + 1, BASE_ROWS + 1 + Math.floor(i / 4))).join("");
    const html = `<p class="hint desc">${esc(App.i18n.tr("hintHome"))}</p><div class="stage"><svg class="diagram" viewBox="0 174 460 567" role="img" aria-label="kendama">` +
      `<g transform="translate(58 174) scale(.508)">${svg}</g></svg>` +
      `<div class="tagrid"><a class="gripbtn press" data-go="grips">${esc(App.i18n.tr("btnGrips"))}</a>${pills}${chips}</div></div>`;
    return { key: "home", title: App.i18n.tr("pageHome"), html, page: "home", cls: "home" };
  }

  App.views.home = home;
})();
