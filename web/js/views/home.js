/* 首頁：劍玉部位圖、部位標籤膠囊與類型標籤。 */
(() => {
  const { esc } = App.util;
  /* 膠囊在示意圖上的座標 */
  const PILLS = {
    "ken-01-tip": [282, 191], "ken-02-Spike": [283, 232], "stall-02-upper_rim_of_cup": [386, 191],
    "cup-01-big_small_cup": [386, 232], "stall-03-lower_rim_of_cup": [386, 273], "string": [385, 397],
    "tama-01-tama_surface": [385, 437], "tama-02-no_hole": [385, 478], "ken-03-joint": [78, 478],
    "ken-04-body": [78, 519], "stall-01-wing_stilt": [78, 718], "cup-02-base_cup": [179, 718],
    "tama-03-hole": [284, 718], "tama-04-bevel": [386, 718],
  };
  const pct = (v) => (Math.round(v * 100) / 100).toFixed(2) + "%";

  function home() {
    const areas = window.KTAP.areas;
    const svg = window.kendama({
      color: (id) => (id ? App.colors.of(id) : App.colors.WOOD),
      wrap: (id, shape) => (App.model.hasTricks(id) ? `<a class="part" data-go="tag:${esc(id)}">${shape}</a>` : shape),
    });
    const pills = Object.keys(PILLS).filter((id) => areas[id]).map((id) => {
      const [x, y] = PILLS[id];
      const pos = `--tint:${esc(App.colors.of(id))};left:${pct(x / 460 * 100)};top:${pct((y - 150) / 595 * 100)}`;
      const name = esc(App.i18n.areaName(areas[id]));
      return App.model.hasTricks(id)
        ? `<a class="pill press" style="${pos}" data-go="tag:${esc(id)}">${name}</a>`
        : `<span class="pill off" style="${pos}">${name}</span>`;
    }).join("");
    const chips = Object.keys(areas).filter((id) => id.startsWith("type-")).map((id) => {
      const tint = `--tint:${esc(App.colors.of(id))}`;
      const name = esc(App.i18n.areaName(areas[id]));
      return App.model.hasTricks(id)
        ? `<a class="chip press" style="${tint}" data-go="tag:${esc(id)}">${name}</a>`
        : `<span class="chip off" style="${tint}">${name}</span>`;
    }).join("");
    const html = `<div class="stage"><svg class="diagram" viewBox="0 150 460 595" role="img" aria-label="kendama">` +
      `<g transform="translate(58 174) scale(.508)">${svg}</g></svg>${pills}</div>` +
      (chips ? `<div class="types">${chips}</div>` : "");
    return { key: "home", title: App.i18n.tr("pageHome"), html, page: "home", cls: "home" };
  }

  App.views.home = home;
})();
