// 畫面外殼：三個窗格、底部列、轉場與捲動位置還原
(function () {
  var App = window.App;
  var PANES = ["left", "mid", "right"];
  var panes = {};      // name -> { el, page, slot, sig, bar, key }
  var scrolls = {};    // 窗格名|key -> scrollTop
  var built = false;

  function isWide() {
    return !!(window.matchMedia && window.matchMedia("(min-width: 1000px)").matches);
  }

  // 決定底部列左邊按鈕與各項 dim（純函式，方便測試）
  function barState(s, wide) {
    var left, leftDim = false;
    if (wide) {
      left = "home"; // 三欄也保留主頁按鈕；整個畫面已在主頁（沒有中欄、右欄）時變灰
      leftDim = s.left === "home" && !s.mid && !s.right;
    } else {
      var ls = App.router.layers(s);
      if (ls.length === 1) {
        left = "home";
        leftDim = s.left === "home";
      } else {
        left = (ls[ls.length - 1] === "right" || s.left !== "home") ? "back" : "home";
      }
    }
    return {
      left: left,
      leftDim: leftDim,
      info: s.left === "info",
      exam: s.left === "exam",
      search: !!s.mid && s.mid.type === "search",
      gear: !!s.right && s.right.type === "settings"
    };
  }

  function viewFor(name, s) {
    var V = App.views;
    if (name === "left") {
      if (s.left === "info") return V.info();
      if (s.left === "exam") return V.exam.index();
      return V.home();
    }
    if (name === "mid") {
      var m = s.mid;
      if (!m) return null;
      if (m.type === "tag") return V.list(m.id);
      if (m.type === "search") return V.search.render(s.q);
      if (m.type === "level") return V.exam.level(m.org, m.level);
      return null;
    }
    var r = s.right;
    if (!r) return null;
    if (r.type === "trick") return V.detail(r.id);
    if (r.type === "settings") return V.settings();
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
    PANES.forEach(function (name) {
      var el = document.createElement("section");
      el.className = "pane";
      el.setAttribute("data-pane", name);
      el.setAttribute("data-page", "other");
      el.innerHTML = '<div class="page"></div><div class="barslot"></div>';
      root.appendChild(el);
      panes[name] = { el: el, page: el.firstChild, slot: el.lastChild, sig: "", bar: "", key: "" };
    });
    built = true;
  }

  function paneBody(p) { return p.page.querySelector("main.body"); }

  function saveScroll(name) {
    var p = panes[name];
    var b = paneBody(p);
    if (b && p.key) scrolls[name + "|" + p.key] = b.scrollTop;
  }

  var quiet = false; // 為 true 時（換語言）新插入的內容不播進場動畫

  // 繪製單一窗格；view 為 null 表示清空
  function paint(name, view, mode, dir) {
    var p = panes[name];
    var prefs = App.prefs.data;
    var sig = view ? [view.key, prefs.lang, mode].join("|") : "";
    if (sig === p.sig) return;
    saveScroll(name);
    p.sig = sig;
    if (!view) {
      p.key = "";
      p.page.innerHTML = "";
      p.el.setAttribute("data-page", "other");
      return;
    }
    var esc = App.util.esc;
    var brand = mode === "n" || name === "left"; // 窄螢幕每頁都有 KTAP；寬螢幕只有主頁欄有
    var head = '<header class="top' + (brand ? "" : " sub") + '">' +
      (brand ? '<h1 class="brand">KTAP</h1>' : "") +
      '<h2 class="ptitle">' + esc(view.title) + "</h2></header>";
    p.page.innerHTML = head + '<main class="body' + (view.cls ? " " + view.cls : "") + '"><div class="col">' + view.html + "</div></main>";
    if (!quiet) p.page.querySelector(".col").classList.add("enter"); // 進場動畫只掛在新內容上
    p.key = view.key;
    p.el.setAttribute("data-page", view.page === "home" ? "home" : "other");
    var b = paneBody(p);
    var saved = scrolls[name + "|" + view.key];
    b.scrollTop = (dir === "pop" && saved) ? saved : 0;
  }

  function doRender(dir) {
    if (!built) build();
    var s = App.router.state();
    var wide = isWide();
    var mode = wide ? "w" : "n";
    var ls = App.router.layers(s);
    var top = ls[ls.length - 1];
    var barPane = wide ? "mid" : top;
    var bar = barHtml(s, wide);

    PANES.forEach(function (name) {
      var show = wide || name === top;
      paint(name, show ? viewFor(name, s) : null, mode, dir);
      var p = panes[name];
      if (show) p.el.setAttribute("data-active", "");
      else p.el.removeAttribute("data-active");
      var hasBar = name === barPane;
      p.el.classList.toggle("has-bar", hasBar);
      var html = hasBar ? bar : "";
      if (html !== p.bar) {
        p.bar = html;
        p.slot.innerHTML = html;
        if (html && !quiet) p.slot.firstElementChild.classList.add("enter");
      }
    });
  }

  function render(opts) {
    quiet = !!(opts && opts.quiet);
    var dir = App.router.takeDirection();
    var wide = isWide();
    if (dir && !wide && document.startViewTransition) {
      var root = document.documentElement;
      root.dataset.move = dir;
      var t;
      try {
        t = document.startViewTransition(function () { doRender(dir); });
      } catch (e) {
        doRender(dir);
        delete root.dataset.move;
        return;
      }
      var done = function () { delete root.dataset.move; };
      t.finished.then(done, done);
    } else {
      doRender(dir);
    }
  }

  App.shell = { render: render, barState: barState, isWide: isWide };
})();
