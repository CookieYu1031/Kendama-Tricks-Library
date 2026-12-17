/* 首頁部位圖。圖形座標沿用「劍玉部位圖.png」，按鈕座標沿用手機示意圖。 */
window.COLORS = {
  "ken-01-tip": "#bbf3e0",
  "ken-02-Spike": "#dad0fc",
  "ken-03-joint": "#b2bcc6",
  "ken-04-body": "#eed0fc",
  "cup-01-big_small_cup": "#ffe699",
  "cup-02-base_cup": "#ffe699",
  "stilt-01-wing_stilt": "#f8cbad",
  "stilt-02-upper_rim_of_cup": "#c5e0b4",
  "stilt-03-lower_rim_of_cup": "#bdd7ee",
  "string": "#b2bcc6",
  "tama-01-tama_surface": "#f9adad",
  "tama-02-no_hole": "#b2bcc6",
  "tama-03-hole": "#ffe1e1",
  "tama-04-bevel": "#eed0fc",
};

window.drawDiagram = function (areas, hasTricks, esc) {
  const C = window.COLORS;
  const cream = "#fff2cc";
  const link = (id, inner, cls = "") =>
    hasTricks(id)
      ? `<a class="${cls}" href="#/tag/${encodeURIComponent(id)}" aria-label="${esc(areas[id].tw)}">${inner}</a>`
      : `<g class="${cls} off">${inner}</g>`;
  /* 圖上的色塊：沒有招式時仍照常上色，只是不能點 */
  const part = (id, shape) =>
    hasTricks(id) ? `<a href="#/tag/${encodeURIComponent(id)}">${shape}</a>` : shape;
  const poly = (points, fill) => `<polygon points="${points}" fill="${fill}"/>`;
  const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  const c = (id) => C[id];

  const string = "M238 310C260 450 280 560 320 605S420 638 460 634S532 590 532 570S528 515 510 509S460 505 445 516S412 565 425 580S500 610 520 630S534 670 532 693";

  const drawing = [
    part("ken-01-tip", poly("210,30 239,2 268,30 269,84 209,84", c("ken-01-tip"))),
    part("ken-02-Spike", poly("209,84 269,84 273,295 205,295", c("ken-02-Spike"))),
    part("ken-04-body", poly("204,400 274,400 290,604 188,604", c("ken-04-body"))),
    poly("188,604 290,604 315,761 163,761", cream),
    poly("157,797 319,797 348,940 128,940", cream),
    part("stilt-01-wing_stilt", `<rect x="132" y="761" width="212" height="36" fill="${c("stilt-01-wing_stilt")}"/>`),
    part("stilt-01-wing_stilt", `<rect x="112" y="940" width="252" height="77" fill="${c("stilt-01-wing_stilt")}"/>`),
    part("cup-02-base_cup", path("M122 1017A183 183 0 0 1 354 1017Z", c("cup-02-base_cup"))),
    path("M80 198A183 183 0 0 0 397 198V494A183 183 0 0 0 80 494Z", cream),
    ...[["1,210 78,198 78,264 1,264", "1,426 78,426 78,494 1,482", 1, 264],
        ["474,210 397,198 397,264 474,264", "474,426 397,426 397,494 474,482", 397, 264]]
      .flatMap(([top, bottom, x, y]) => [
        part("stilt-02-upper_rim_of_cup", poly(top, c("stilt-02-upper_rim_of_cup"))),
        part("stilt-01-wing_stilt", `<rect x="${x}" y="${y}" width="77" height="162" fill="${c("stilt-01-wing_stilt")}"/>`),
        part("stilt-03-lower_rim_of_cup", poly(bottom, c("stilt-03-lower_rim_of_cup"))),
      ]),
    part("cup-01-big_small_cup", path("M1 217A183 183 0 0 1 1 475Z", c("cup-01-big_small_cup"))),
    part("cup-01-big_small_cup", path("M474 217A183 183 0 0 0 474 475Z", c("cup-01-big_small_cup"))),
    part("tama-01-tama_surface", path("M462 1017A170 170 0 1 1 606 1017Z", c("tama-01-tama_surface"))),
    part("tama-03-hole", poly("501,987 505,783 534,755 563,783 566,987", c("tama-03-hole"))),
    part("tama-04-bevel", poly("501,987 566,987 606,1017 462,1017", c("tama-04-bevel"))),
    `<path d="${string}" fill="none"/>`,
    part("string", `<path d="${string}" fill="none" stroke="transparent" stroke-width="36"/>`),
    `<circle cx="238" cy="310" r="4" fill="#000"/>`,
    ...[["ken-03-joint", 201, 410], ["tama-02-no_hole", 626, 797]].map(([id, x, y]) =>
      part(id, `<circle cx="${x}" cy="${y}" r="23" fill="#8884" stroke-dasharray="10 7"/>`)),
  ].join("");

  const pills = [
    ["ken-01-tip", 281, 235], ["ken-02-Spike", 281, 275],
    ["stilt-02-upper_rim_of_cup", 384, 235], ["cup-01-big_small_cup", 383, 275],
    ["stilt-03-lower_rim_of_cup", 383, 316], ["string", 383, 440],
    ["tama-01-tama_surface", 383, 480], ["tama-02-no_hole", 383, 520],
    ["ken-03-joint", 78, 520], ["ken-04-body", 78, 561],
    ["stilt-01-wing_stilt", 76, 756], ["cup-02-base_cup", 177, 756],
    ["tama-03-hole", 282, 756], ["tama-04-bevel", 384, 756],
  ].filter(([id]) => areas[id]).map(([id, x, y]) =>
    link(id, `<rect x="${x - 46}" y="${y - 18}" width="92" height="36" rx="18" fill="${c(id)}"/>` +
             `<text x="${x}" y="${y}">${esc(areas[id].tw)}</text>`, "pill")).join("");

  return `<svg class="diagram" viewBox="0 155 457 625" role="img" aria-label="劍玉部位圖">
    <text class="hint" x="45" y="180">點擊部位/標籤查詢招式</text>
    <g transform="translate(58 213) scale(.508)" stroke="#000" stroke-width="3.5">${drawing}</g>
    ${pills}
  </svg>`;
};
