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

  function levelTitle(org, lv) {
    const a = App.i18n.examName(org), b = App.i18n.examName(lv);
    return a + (/[A-Za-z0-9]$/.test(a) && /^[A-Za-z0-9]/.test(b) ? " " : "") + b; // 兩邊都是英數字才加空格（JKA SLC），中文接中文不加
  }

  function slotsHtml(sec) {
    const lb = sec.label ? App.i18n.examName(sec.label) : "";
    const sect = lb ? `<div class="sect w-2x2${lb.length > 3 ? " long" : ""}">${esc(lb)}</div>` : "";
    return `<div class="widgets">${sect}${(sec.slots || []).map(slot).join("")}</div>`;
  }

  function level(o, l) {
    const org = exams()[o];
    const lv = org && org.levels && org.levels[l];
    const key = `level:${o}:${l}`;
    if (!lv) return { key, title: App.i18n.tr("pageExam"), html: `<p class="empty">${esc(App.i18n.tr("empty"))}</p>` };
    const title = levelTitle(org, lv);
    const secs = lv.sections || [];
    if (lv.menu) { // 選單型（SLC）：級別名稱佔一排的尾端空位，各區段（No.1…）各一格，點進去才有招式格子
      const k = secs.length % 4;
      const span = k === 0 ? 4 : 4 - k;
      const html = `<div class="widgets"><div class="org w-1x${span}">${esc(App.i18n.examName(lv))}</div>` +
        secs.map((sec, i) => `<a class="lv w-1x1 press" data-go="sub:${o}:${l}:${i}">${esc(App.i18n.examName(sec.label))}</a>`).join("") + "</div>";
      return { key, title, html };
    }
    const html = secs.map(slotsHtml).join('<hr class="rule">');
    return { key, title, html: html || `<p class="empty">${esc(App.i18n.tr("empty"))}</p>` };
  }

  function sub(o, l, i) {
    const org = exams()[o];
    const lv = org && org.levels && org.levels[l];
    const sec = lv && lv.sections && lv.sections[i];
    const key = `sub:${o}:${l}:${i}`;
    if (!sec) return { key, title: App.i18n.tr("pageExam"), html: `<p class="empty">${esc(App.i18n.tr("empty"))}</p>` };
    const title = levelTitle(org, lv) + " " + App.i18n.examName(sec.label);
    return { key, title, html: slotsHtml(sec) };
  }

  App.views.exam = { index, level, sub };
})();
