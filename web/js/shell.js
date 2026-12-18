// 畫面外殼：動態欄數（1–5 欄）、底部列、設定二級介面、轉場與捲動位置還原
(function () {
  var App = window.App;
  var MAXCOLS = 5;
  var panes = [];      // idx -> { el, page, slot, sig, bar, key }
  var scrolls = {};    // idx|key -> scrollTop
  var built = false;
  var sheet = null;
  var barfix = null;   // 固定在整個畫面底部正中央的底部列
  var barHtmlCache = "";
  var sheetTimer = 0;
  var sheetSig = "";

  // 目前視窗塞得下幾欄（每欄嚴格 9:19.5、高度略低於螢幕、間距 10px）；手機與窄視窗為 1
  function capacity() {
    var W = window.innerWidth, H = window.innerHeight;
    if (W < 520) return 1;
    var ph = Math.min(H - 58, 996.67);
    var pw = ph * 9 / 19.5;
    return Math.max(1, Math.min(MAXCOLS, Math.floor((W + 10) / (pw + 10))));
  }
  function isWide() { return capacity() >= 2; }

  // 決定底部列左邊按鈕與各項 dim（純函式，方便測試）
  function barState(s, wide) {
    var left, leftDim = false;
    var n = s.stack.length;
    if (wide) {
      left = "home"; // 多欄也保留主頁按鈕；整個畫面只有主頁時變灰
      leftDim = n === 0;
    } else if (n === 0) {
      left = "home";
      leftDim = true;
    } else {
      left = n === 1 ? "home" : "back";
    }
    var t = n ? s.stack[0].type : "";
    return {
      left: left,
      leftDim: leftDim,
      info: t === "info",
      exam: t === "exam",
      search: t === "search",
      gear: s.sheet === "settings"
    };
  }

  // 第 k 欄（0＝主頁）的內容
  function viewFor(k, s) {
    var V = App.views;
    if (k === 0) return V.home();
    var e = s.stack[k - 1];
    if (!e) return null;
    if (e.type === "tag") return V.list(e.id);
    if (e.type === "search") return V.search.render(s.q);
    if (e.type === "exam") return V.exam.index();
    if (e.type === "info") return V.info();
    if (e.type === "level") return V.exam.level(e.org, e.level);
    if (e.type === "trick") return V.detail(e.id);
    return null;
  }

  function barHtml(s, wide) {
    var st = barState(s, wide);
    var tr = App.i18n.tr;
    var I = App.icons;
    var d = function (b) { return b ? " dim" : ""; };
    var h = '<nav class="bar">';
    if (st.left === "gap") {
      h += '<span class="round-gap"></span>';
    } else {
      var go = st.left === "back" ? "back" : "home";
      var ic = st.left === "back" ? I.back : I.home;
      var lb = st.left === "back" ? tr("aBack") : tr("aHome");
      h += '<button class="round press' + d(st.leftDim) + '" data-go="' + go + '" aria-label="' + App.util.esc(lb) + '"' +
        (st.leftDim ? " disabled" : "") + ">" + ic + "</button>";
    }
    h += '<div class="tabs">' +
      '<span class="tab off' + d(st.info) + '">' + App.util.esc(tr("barInfo")) + "</span>" +
      '<button class="tab' + d(st.exam) + '" data-go="exam">' + App.util.esc(tr("barExam")) + "</button>" +
      '<button class="tab icon' + d(st.search) + '" data-go="search" aria-label="' + App.util.esc(tr("aSearch")) + '">' + I.search + "</button>" +
      "</div>";
    h += '<button class="round press' + d(st.gear) + '" data-go="settings" aria-label="' + App.util.esc(tr("aSettings")) + '">' + I.gear + "</button>";
    return h + "</nav>";
  }

  function build() {
    var root = document.getElementById("app");
    for (var i = 0; i < MAXCOLS; i++) {
      var el = document.createElement("section");
      el.className = "pane";
      el.setAttribute("data-idx", String(i));
      el.setAttribute("data-page", "other");
      el.innerHTML = '<div class="page"></div>';
      root.appendChild(el);
      panes.push({ el: el, page: el.firstChild, sig: "", key: "" });
    }
    barfix = document.createElement("div");
    barfix.className = "barfix";
    document.body.appendChild(barfix);
    sheet = document.createElement("div");
    sheet.id = "sheet";
    sheet.className = "sheet-wrap";
    sheet.setAttribute("data-state", "closed");
    document.body.appendChild(sheet);
    built = true;
  }

  function paneBody(p) { return p.page.querySelector("main.body"); }

  function saveScroll(idx) {
    var p = panes[idx];
    var b = paneBody(p);
    if (b && p.key) scrolls[idx + "|" + p.key] = b.scrollTop;
  }

  var quiet = false; // 為 true 時（換語言、縮放視窗）新插入的內容不播進場動畫

  // 繪製單一欄；view 為 null 表示清空
  function paint(idx, view, mode, dir) {
    var p = panes[idx];
    var prefs = App.prefs.data;
    var sig = view ? [view.key, prefs.lang, mode].join("|") : "";
    if (sig === p.sig) return;
    saveScroll(idx);
    p.sig = sig;
    if (!view) {
      p.key = "";
      p.page.innerHTML = "";
      p.el.setAttribute("data-page", "other");
      return;
    }
    var esc = App.util.esc;
    var brand = mode === "n" || idx === 0; // 窄螢幕每頁都有 KTL；多欄只有主頁欄有
    var head = '<header class="top' + (brand ? "" : " sub") + '">' +
      (brand ? '<h1 class="brand"><button class="brand-btn" data-go="about" aria-label="' + esc(App.i18n.tr("aAbout")) + '">KTL</button></h1>' : "") +
      '<h2 class="ptitle">' + esc(view.title) + "</h2></header>";
    p.page.innerHTML = head + '<main class="body' + (view.cls ? " " + view.cls : "") + '"><div class="col">' + view.html + "</div></main>";
    if (!quiet) p.page.querySelector(".col").classList.add("enter"); // 進場動畫只掛在新內容上
    p.key = view.key;
    p.el.setAttribute("data-page", view.page === "home" ? "home" : "other");
    var b = paneBody(p);
    var saved = scrolls[idx + "|" + view.key];
    b.scrollTop = (dir === "pop" && saved) ? saved : 0;
  }

  // 二級介面（設定）：疊在所有欄上，右上角 × 關閉
  function paintSheet(s) {
    sheet.toggleAttribute("data-wide", isWide());
    var state = sheet.getAttribute("data-state");
    if (s.sheet) {
      var lang = App.prefs.data.lang + "|" + s.sheet;
      if (state === "open" && sheetSig === lang) return;
      var old = sheet.querySelector(".body");
      var top = old ? old.scrollTop : 0;
      var v = s.sheet === "about" ? App.views.about() : App.views.settings();
      var tr = App.i18n.tr;
      sheet.innerHTML = '<div class="scrim" data-go="closeset"></div>' +
        '<section class="pane sheet" role="dialog" aria-modal="true" data-page="other">' +
        '<header class="top sub"><h2 class="ptitle">' + App.util.esc(v.title) + "</h2>" +
        '<button class="sheet-x press" data-go="closeset" aria-label="' + App.util.esc(tr("aClose")) + '">' + App.icons.close + "</button></header>" +
        '<main class="body settings"><div class="col">' + v.html + "</div></main></section>";
      sheetSig = lang;
      clearTimeout(sheetTimer);
      if (state !== "open") {
        sheet.setAttribute("data-state", "open");
      } else if (old) {
        sheet.querySelector(".body").scrollTop = top;
      }
    } else if (state === "open") {
      sheet.setAttribute("data-state", "closing");
      clearTimeout(sheetTimer);
      sheetTimer = setTimeout(function () {
        if (sheet.getAttribute("data-state") === "closing") {
          sheet.setAttribute("data-state", "closed");
          sheet.innerHTML = "";
          sheetSig = "";
        }
      }, 450);
    }
  }

  function springEasing() {
    var v = getComputedStyle(document.documentElement).getPropertyValue("--spring-smooth").trim();
    return v || "cubic-bezier(.32,.72,0,1)";
  }

  // 多欄：欄位增減時，留下來的欄用彈簧平移到新位置（FLIP）
  function flip(before) {
    if (!before || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var ease = springEasing();
    panes.forEach(function (p, i) {
      if (!(i in before) || !p.el.hasAttribute("data-active")) return;
      var dx = before[i] - p.el.getBoundingClientRect().left;
      if (Math.abs(dx) < 1) return;
      var kf = [{ transform: "translateX(" + dx + "px)" }, { transform: "none" }];
      try { p.el.animate(kf, { duration: 550, easing: ease }); }
      catch (e) { p.el.animate(kf, { duration: 550, easing: "cubic-bezier(.32,.72,0,1)" }); }
    });
  }

  function doRender(dir, noflip) {
    if (!built) build();
    var s = App.router.state();
    var cap = capacity();
    var wide = cap >= 2;
    var mode = wide ? "w" : "n";
    var L = App.router.count(s);
    var first = wide ? Math.max(0, L - cap) : L - 1; // 可見的最左欄
    var bar = barHtml(s, wide);
    document.getElementById("app").setAttribute("data-cols", String(cap));

    var before = null;
    if (wide && !noflip) {
      before = {};
      panes.forEach(function (p, i) {
        if (p.el.hasAttribute("data-active")) before[i] = p.el.getBoundingClientRect().left;
      });
    }

    panes.forEach(function (p, i) {
      var show = i >= first && i < L;
      paint(i, show ? viewFor(i, s) : null, mode, dir);
      if (show) p.el.setAttribute("data-active", "");
      else p.el.removeAttribute("data-active");
      p.el.classList.toggle("has-bar", show); // 每個可見欄都在底部列上方結束
    });
    if (bar !== barHtmlCache) {
      barHtmlCache = bar;
      barfix.innerHTML = bar;
      if (!quiet) barfix.firstElementChild.classList.add("enter");
    }
    paintSheet(s);
    if (before) flip(before);
  }

  function render(opts) {
    quiet = !!(opts && opts.quiet);
    var dir = App.router.takeDirection();
    if (dir && !isWide() && document.startViewTransition) {
      var root = document.documentElement;
      root.dataset.move = dir;
      var t;
      try {
        t = document.startViewTransition(function () { doRender(dir, true); });
      } catch (e) {
        doRender(dir, true);
        delete root.dataset.move;
        return;
      }
      var done = function () { delete root.dataset.move; };
      t.finished.then(done, done);
    } else {
      doRender(dir, !!(opts && opts.noflip));
    }
  }

  App.shell = { render: render, barState: barState, isWide: isWide, capacity: capacity };
})();
