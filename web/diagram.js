/* 首頁部位圖。座標是「劍玉部位圖.png」（705×1018）的像素座標，弧線為正圓弧，線的走向取自原圖輪廓點。 */
(() => {
  /* 通過所有點的平滑曲線（centripetal Catmull-Rom 轉三次貝茲） */
  function spline(p) {
    const at = (i) => p[Math.max(0, Math.min(p.length - 1, i))];
    const dist = (a, b) => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1e-6;
    let d = "";
    for (let i = 0; i < p.length - 1; i++) {
      const [p0, p1, p2, p3] = [at(i - 1), p[i], p[i + 1], at(i + 2)];
      const d1 = dist(p0, p1), d2 = dist(p1, p2), d3 = dist(p2, p3);
      const c = [0, 1].map((k) => p1[k] + (d1 * d1 * p2[k] - d2 * d2 * p0[k] + (d2 * d2 - d1 * d1) * p1[k]) / (3 * d1 * (d1 + d2)));
      const e = [0, 1].map((k) => p2[k] + (d3 * d3 * p1[k] - d2 * d2 * p3[k] + (d2 * d2 - d3 * d3) * p2[k]) / (3 * d3 * (d3 + d2)));
      d += `C${[...c, ...e, ...p2].map((v) => v.toFixed(1)).join(" ")}`;
    }
    return d;
  }
  const curve = (p) => `M${p[0]}${spline(p)}`;

  /* 原圖的弧線都是圓形裁切出來的，半徑相同 */
  const R = 183;
  const arc = (x, y, sweep = 0) => `A${R} ${R} 0 0 ${sweep} ${x} ${y}`;

  const string = [[238.3, 310], [246.5, 370], [254.5, 410], [262.5, 450], [271.5, 490], [281.5, 520], [294.5, 560], [309.5, 590], [325.5, 610], [358, 630], [386, 636.3], [420, 637.5], [460, 632.5], [490, 617.5], [517, 590], [532.5, 560], [532.5, 540], [523.5, 520], [512, 511.5], [490, 506], [460, 508.5], [445, 515], [425.5, 540], [419.5, 560], [424, 578], [439, 590], [460, 600], [486, 610], [505, 620], [522.5, 636], [532.5, 665], [532, 694]];

  const poly = (points) => `M${points}Z`;

  /* [部位 id（null 表示木身）, 路徑]：只填色，依疊放順序。相鄰色塊共用同一組座標 */
  const shapes = [
    ["ken-01-tip", poly("210,31 239,2 268,31 269,84 209,84")],
    ["ken-02-Spike", poly("209,84 269,84 273,295 205,295")],
    ["ken-04-body", poly("206,385 272,385 290,604 188,604")],
    [null, poly("188,604 290,604 315,761 163,761")],
    [null, poly("157,797 319,797 348,940 128,940")],
    ["stall-01-wing_stilt", poly("132,761 344,761 344,797 132,797")],
    ["stall-01-wing_stilt", poly("112,940 364,940 364,1017 112,1017")],
    ["cup-02-base_cup", `M122.5 1017${arc(353.5, 1017, 1)}Z`],
    [null, `M80 198${arc(397, 198)}L397 494${arc(80, 494)}Z`],
    ["stall-02-upper_rim_of_cup", poly("1,210 80,198 80,264.5 1,264.5")],
    ["stall-01-wing_stilt", poly("1,264.5 80,264.5 80,426.5 1,426.5")],
    ["stall-03-lower_rim_of_cup", poly("1,426.5 80,426.5 80,494 1,482")],
    ["stall-02-upper_rim_of_cup", poly("476,210 397,198 397,264.5 476,264.5")],
    ["stall-01-wing_stilt", poly("397,264.5 476,264.5 476,426.5 397,426.5")],
    ["stall-03-lower_rim_of_cup", poly("397,426.5 476,426.5 476,482 397,494")],
    ["cup-01-big_small_cup", `M1 217${arc(1, 475, 1)}Z`],
    ["cup-01-big_small_cup", `M476 217${arc(476, 475)}Z`],
    ["tama-01-tama_surface", "M461.7 1017A170.3 170.3 0 1 1 606 1017Z"],
    ["tama-03-hole", poly("501.3,986.7 505,783 534,755 563,783 566.3,986.7")],
    ["tama-04-bevel", poly("501.3,986.7 566.3,986.7 606,1017 461.7,1017")],
  ];

  /* 輪廓另外畫一層，每條邊只出現一次，避免雙線或線條變粗 */
  const outline = [
    "M209 84L210 31L239 2L268 31L269 84Z",
    "M209 84L205.15 286.4M269 84L272.85 286.3",
    "M204.35 405.7L188 604L290 604L273.7 405.9",
    "M188 604L163 761M290 604L315 761M157 797L128 940M319 797L348 940",
    "M132 761H344V797H132Z",
    "M112 940H364V1017H112Z",
    `M122.5 1017${arc(353.5, 1017, 1)}`,
    `M80 198${arc(397, 198)}L397 494${arc(80, 494)}Z`,
    `M80 198L1 210V482L80 494M35.1 264.5H80M35.6 426.5H80M1 217${arc(1, 475, 1)}`,
    `M397 198L476 210V482L397 494M441.9 264.5H397M441.4 426.5H397M476 217${arc(476, 475)}`,
    "M461.7 1017A170.3 170.3 0 1 1 606 1017Z",
    "M501.3 986.7L505 783L534 755L563 783L566.3 986.7ZM501.3 986.7L461.7 1017M566.3 986.7L606 1017",
  ].join("");
  const markers = [["ken-03-joint", 201, 410], ["tama-02-no_hole", 626, 797]];

  /* color(id) 回傳色票色（濃淡由 CSS 決定）；wrap(id, markup) 決定是否加連結 */
  window.kendama = ({ color, wrap }) => {
    const body = shapes.map(([id, d]) => {
      const shape = `<path class="fill" d="${d}" style="--tint:${color(id)}"/>`;
      return id ? wrap(id, shape) : shape;
    }).join("");
    const line = curve(string);
    return body +
      `<path class="outline" d="${outline}" fill="none"/>` +
      `<path class="string" d="${line}" fill="none"/>` +
      wrap("string", `<path class="hit" d="${line}" fill="none"/>`) +
      `<circle class="dot" cx="238.3" cy="310" r="4.5"/><ellipse class="dot" cx="532" cy="694" rx="4.5" ry="2.5"/>` +
      markers.map(([id, x, y]) =>
        wrap(id, `<circle class="marker" cx="${x}" cy="${y}" r="23" stroke-dasharray="10 7"/>`)).join("");
  };
})();
