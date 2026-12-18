// 畫面外殼：動態欄數（1–5 欄）、底部列、關於（最左）／設定（最右）額外欄、轉場與捲動位置還原
(function () {
  var App = window.App;
  var MAXCOLS = 5;
  var panes = [];      // idx -> { el, page, sig, key, id }
  var extras = {};     // "about"（排在最左）、"settings"（排在最右）：與一般欄相同的窗格
  var scrolls = {};    // idx|key -> scrollTop
  var built = false;
  var barfix = null;   // 固定在整個畫面底部正中央的底部列
  var barHtmlCache = "";

  // 目前視窗塞得下幾欄（每欄嚴格 9:19.5、高度略低於螢幕、間距 10px）；手機與窄視窗為 1
  function capacity() {
    var W = window.innerWidth, H = window.innerHeight;
    if (W < 520 || H < 500) return 1; // 寬或高小於 500px（手機）只能單欄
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
      leftDim = n === 0 && !s.sheet;
    } else if (s.sheet) {
      left = "back"; // 窄螢幕的關於／設定是疊上去的一頁，返回＝關閉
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

  // 播放影片時，底部列只剩「× ｜ 速度滑條 ｜ 鏡像」，位置與一般底部列相同
  function playBarHtml() {
    var tr = App.i18n.tr, I = App.icons, esc = App.util.esc;
    return '<nav class="bar playbar">' +
      '<button class="round press" data-go="closeplayer" aria-label="' + esc(tr("aClose")) + '">' + I.close + "</button>" +
      '<div class="tabs"><span class="pl-rate">1×</span>' + App.player.rangeHtml() + "</div>" +
      '<button class="round press" data-pl-flip type="button" aria-label="' + esc(tr("pMirror")) + '">' + I.flip + "</button>" +
      "</nav>";
  }

  function barHtml(s, wide) {
    if (App.player && App.player.isOpen() && !App.player.locked()) return playBarHtml();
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
      var dim = st.leftDim;
      h += '<button class="round press' + d(dim) + '" data-go="' + go + '" aria-label="' + App.util.esc(lb) + '"' +
        (dim ? " disabled" : "") + ">" + ic + "</button>";
    }
    h += '<div class="tabs">' +
      '<span class="tab icon off' + d(st.info) + '" role="img" aria-label="' + App.util.esc(tr("barInfo")) + '">' + I.info + "</span>" +
      '<button class="tab icon' + d(st.exam) + '" data-go="exam" aria-label="' + App.util.esc(tr("barExam")) + '">' + I.exam + "</button>" +
      '<button class="tab icon' + d(st.search) + '" data-go="search" aria-label="' + App.util.esc(tr("aSearch")) + '">' + I.search + "</button>" +
      "</div>";
    h += '<button class="round press' + d(st.gear) + '" data-go="settings" aria-label="' + App.util.esc(tr("aSettings")) + '">' + I.gear + "</button>";
    return h + "</nav>";
  }

  function build() {
    var root = document.getElementById("app");
    var make = function (id, kind) {
      var el = document.createElement("section");
      el.className = "pane";
      if (kind) el.setAttribute("data-kind", kind); else el.setAttribute("data-idx", String(id));
      el.setAttribute("data-page", "other");
      el.innerHTML = '<div class="page"></div>';
      root.appendChild(el);
      return { el: el, page: el.firstChild, sig: "", key: "", id: id };
    };
    extras.about = make("about", "about"); // DOM 順序＝畫面順序：關於 | 主頁… | 設定
    for (var i = 0; i < MAXCOLS; i++) panes.push(make(i));
    extras.settings = make("settings", "settings");
    barfix = document.createElement("div");
    barfix.className = "barfix";
    document.body.appendChild(barfix);
    built = true;
  }

  function paneBody(p) { return p.page.querySelector("main.body"); }

  function saveScroll(p) {
    var b = paneBody(p);
    if (b && p.key) scrolls[p.id + "|" + p.key] = b.scrollTop;
  }

  var quiet = false; // 為 true 時（換語言、縮放視窗）新插入的內容不播進場動畫

  // 繪製單一欄；view 為 null 表示清空
  function paint(p, view, mode, dir) {
    var prefs = App.prefs.data;
    var sig = view ? [view.key, prefs.lang, mode].join("|") : "";
    if (sig === p.sig) return;
    saveScroll(p);
    p.sig = sig;
    if (!view) {
      p.key = "";
      p.page.innerHTML = "";
      p.el.setAttribute("data-page", "other");
      return;
    }
    var esc = App.util.esc;
    var same = p.key === view.key; // 只是換語言／縮放：保留捲動位置
    var isExtra = typeof p.id === "string";
    var brand = isExtra || mode === "n" || p.id === 0; // 窄螢幕每頁都有 KTL；多欄只有主頁欄與關於／設定欄有
    var head = '<header class="top' + (brand ? "" : " sub") + '">' +
      (brand ? '<h1 class="brand">' + (isExtra ? "KTL" : '<button class="brand-btn" data-go="about" aria-label="' + esc(App.i18n.tr("aAbout")) + '">KTL</button>') + "</h1>" : "") +
      '<h2 class="ptitle">' + esc(view.title) + "</h2></header>";
    p.page.innerHTML = head + '<main class="body' + (view.cls ? " " + view.cls : "") + '"><div class="col">' + view.html + "</div></main>";
    if (!quiet) p.page.querySelector(".col").classList.add("enter"); // 進場動畫只掛在新內容上
    p.key = view.key;
    p.el.setAttribute("data-page", view.page === "home" ? "home" : "other");
    var b = paneBody(p);
    var saved = scrolls[p.id + "|" + view.key];
    b.scrollTop = ((same || dir === "pop") && saved) ? saved : 0;
  }

  function springEasing() {
    var v = getComputedStyle(document.documentElement).getPropertyValue("--spring-smooth").trim();
    return v || "cubic-bezier(.32,.72,0,1)";
  }

  // 多欄：欄位增減時，留下來的欄用彈簧平移到新位置（FLIP）
  function flip(before) {
    if (!before || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var ease = springEasing();
    allPanes().forEach(function (p, i) {
      if (!(i in before) || !p.el.hasAttribute("data-active")) return;
      var dx = before[i] - p.el.getBoundingClientRect().left;
      if (Math.abs(dx) < 1) return;
      var kf = [{ transform: "translateX(" + dx + "px)" }, { transform: "none" }];
      try { p.el.animate(kf, { duration: 550, easing: ease }); }
      catch (e) { p.el.animate(kf, { duration: 550, easing: "cubic-bezier(.32,.72,0,1)" }); }
    });
  }

  // 畫面順序：關於 | 主頁與各欄 | 設定
  function allPanes() { return [extras.about].concat(panes, [extras.settings]); }

  function doRender(dir, noflip) {
    if (!built) build();
    var s = App.router.state();
    var cap = capacity();
    var wide = cap >= 2;
    var mode = wide ? "w" : "n";
    var L = App.router.count(s);
    var first = wide ? Math.max(0, L - cap) : L - 1; // 可見的最左欄
    var last = L - 1;                                // 可見的最右欄
    // 關於加在最左、設定加在最右；放不下時暫時蓋住該側最外面的一欄
    if (s.sheet && last - first + 2 > cap) {
      if (s.sheet === "about") first++; else last--;
    }
    var bar = barHtml(s, wide);
    document.getElementById("app").setAttribute("data-cols", String(cap));

    var before = null;
    var all = allPanes();
    if (wide && !noflip) {
      before = {};
      all.forEach(function (p, i) {
        if (p.el.hasAttribute("data-active")) before[i] = p.el.getBoundingClientRect().left;
      });
    }

    var show = function (p, view) {
      paint(p, view, mode, dir);
      if (view) p.el.setAttribute("data-active", "");
      else p.el.removeAttribute("data-active");
      p.el.classList.toggle("has-bar", !!view); // 每個可見欄都在底部列上方結束
    };
    panes.forEach(function (p, i) {
      show(p, i >= first && i <= last ? viewFor(i, s) : null);
    });
    show(extras.about, s.sheet === "about" ? App.views.about() : null);
    show(extras.settings, s.sheet === "settings" ? App.views.settings() : null);
    if (bar !== barHtmlCache) {
      barHtmlCache = bar;
      barfix.innerHTML = bar;
      if (!quiet) barfix.firstElementChild.classList.add("enter");
      if (App.player && App.player.sync) App.player.sync();
    }
    if (before) flip(before);
    fitText();
  }

  // 加入主畫面卡片：每句一行，太長就縮小字級（以倍率 --fit 表示，隨欄寬等比縮放），各語言行數一致
  function fitText() {
    Array.prototype.forEach.call(document.querySelectorAll(".install p"), function (p) {
      var h = p.parentNode.querySelector("h3");
      if (h) { // 標題要避開右上角的 + 圖示
        h.style.setProperty("--fith", "1");
        var ha = h.clientWidth;
        if (ha > 0 && h.scrollWidth > ha) h.style.setProperty("--fith", String(Math.floor((ha / h.scrollWidth) * 100) / 100));
      }
      p.style.setProperty("--fit", "1");
      var avail = p.clientWidth, widest = 0;
      Array.prototype.forEach.call(p.querySelectorAll(".ln"), function (l) { widest = Math.max(widest, l.scrollWidth); });
      if (avail > 0 && widest > avail) p.style.setProperty("--fit", String(Math.floor((avail / widest) * 100) / 100));
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitText);
  window.addEventListener("resize", fitText);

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
