/* 檢定段位：單位與級別的首頁，以及各級別的格子頁。 */
(() => {
  const { esc } = App.util;
  const exams = () => window.KTAP.exams || [];

  function index() {
    const list = exams();
    const html = list.length
      ? list.map((org, o) => {
        const lv = org.levels || [];
        const k = lv.length % 4;
        const span = k === 0 ? 4 : 4 - k;
        return `<div class="widgets"><div class="org w-1x${span}">${esc(App.i18n.examName(org))}</div>` +
          lv.map((l, i) => `<a class="lv w-1x1 press" data-go="level:${o}:${i}">${esc(App.i18n.examName(l))}</a>`).join("") + "</div>";
      }).join('<hr class="rule">')
      : `<p class="empty">${esc(App.i18n.tr("empty"))}</p>`;
    return { key: "exam", title: App.i18n.tr("pageExam"), html };
  }

  function slot(s) {
    const no = `<i class="no">${esc(s.no)}</i>`;
    const t = s.trick && window.KTAP.tricks[s.trick];
    if (t) {
      const img = t.image ? `<img src="${esc(t.image)}" class="fade" alt="" decoding="async">` : "";
      return `<a class="card slot w-2x2 press" data-go="trick:${esc(s.trick)}">${no}${img}<b>${esc(App.i18n.trickName(t))}</b></a>`;
    }
    const name = s.name ? `<b class="plain">${esc(s.name)}</b>` : "";
    return `<div class="card slot w-2x2">${no}${name}</div>`;
  }

  function level(o, l) {
    const org = exams()[o];
    const lv = org && org.levels && org.levels[l];
    const key = `level:${o}:${l}`;
    if (!lv) return { key, title: App.i18n.tr("pageExam"), html: `<p class="empty">${esc(App.i18n.tr("empty"))}</p>` };
    const title = App.i18n.examName(org) + (App.prefs.data.lang === "en" ? " " : "") + App.i18n.examName(lv);
    const html = (lv.sections || []).map((sec) => {
      const sect = sec.label ? `<div class="sect w-2x2">${esc(App.i18n.examName(sec.label))}</div>` : "";
      return `<div class="widgets">${sect}${(sec.slots || []).map(slot).join("")}</div>`;
    }).join('<hr class="rule">');
    return { key, title, html: html || `<p class="empty">${esc(App.i18n.tr("empty"))}</p>` };
  }

  App.views.exam = { index, level };
})();
