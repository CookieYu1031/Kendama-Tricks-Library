// 畫面外殼：動態欄數（1–5 欄）、底部列、關於（最左）／設定（最右）額外欄、轉場與捲動位置還原
(function () {
  var App = window.App;
  var MAXCOLS = 5;

  // 實際可視高度：iPad 的 Chrome 等瀏覽器的 dvh 會把網址列、分頁列算進去，底部列就被擠到畫面外；
  // 改用 innerHeight 量到的值（獨立視窗仍用 CSS 的 lvh 處理，不覆寫）
  (function () {
    var root = document.documentElement;
    var standalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
    function setH() {
      var h;
      if (standalone) return; // 獨立視窗：網頁實際可用的範圍就是 innerHeight（螢幕底部另有系統保留的空白，網頁畫不到），維持 CSS 的 dvh
      {
        h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
      }
      root.style.setProperty("--app-h", Math.round(h) + "px");
    }
    setH();
    window.addEventListener("resize", setH);
    window.addEventListener("orientationchange", setH);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", setH);
  })();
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
    var n = s.stack.length;
    var left = "home"; // 左下角固定是主頁鍵（影片播放時另有專屬列）；上一頁靠右滑手勢
    var leftDim = n === 0 && !s.sheet; // 已在主頁（沒有任何開著的頁面）時變灰
    var t = n ? s.stack[0].type : "";
    return {
      left: left,
      leftDim: leftDim,
      info: t === "info",
      exam: t === "exam",
      search: t === "search",
      gear: s.sheet === "settings" || !!s.keep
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
    if (e.type === "sub") return V.exam.sub(e.org, e.level, e.sub);
    if (e.type === "trick") return V.detail(e.id);
    if (e.type === "grips") return V.grip.index();
    if (e.type === "refs") return V.refs();
    if (e.type === "club") return V.club();
    if (e.type === "grip") return V.grip.detail(e.id);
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
    h += '<button class="round press' + d(st.gear) + '" data-go="settings"' + (wide && st.gear ? " disabled" : "") + ' aria-label="' + App.util.esc(tr("aSettings")) + '">' + I.gear + "</button>";
    return h + "</nav>";
  }

  function build() {
    var root = document.getElementById("app");
    var make = function (id, kind) {
      var el = document.createElement("section");
      el.className = "pane";
      if (kind) el.setAttribute("data-kind", kind); else el.setAttribute("data-idx", String(id));
      el.setAttribute("data-page", "other");
      el.innerHTML = '<div class="page"></div><div class="sbar" aria-hidden="true"><i></i></div>';
      root.appendChild(el);
      return { el: el, page: el.firstChild, sig: "", key: "", id: id, cache: new Map() };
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

  var quiet = false; // 為 true 時（換語言、縮放視窗）新插入的內容不播進場動畫
  var PAGE_CACHE = 8; // 每欄保留最近幾頁的畫面（返回時直接放回去，像原生 App 的導覽堆疊）

  // 把目前這一頁的 DOM 收進快取（連同捲動位置），之後回到同一頁時直接放回，不重畫、圖片不重新解碼
  function stash(p) {
    if (!p.sig || !p.page.firstChild) return;
    var b = paneBody(p);
    var top = b ? (b.scrollTop || b._top || 0) : 0; // 欄位被 display:none 時瀏覽器會把 scrollTop 歸零，改用捲動時記下的值
    if (p.key) scrolls[p.id + "|" + p.key] = top;
    var col = p.page.querySelector(".col");
    if (col) col.classList.remove("enter"); // 放回時不重播進場動畫
    var frag = document.createDocumentFragment();
    while (p.page.firstChild) frag.appendChild(p.page.firstChild);
    p.cache.delete(p.sig);
    p.cache.set(p.sig, { frag: frag, top: top });
    if (p.cache.size > PAGE_CACHE) p.cache.delete(p.cache.keys().next().value);
  }

  function headHtml(p, view, mode) {
    var esc = App.util.esc;
    var isExtra = typeof p.id === "string";
    var brand = isExtra || mode === "n" || p.id === 0; // 窄螢幕每頁都有 KTL；多欄只有主頁欄與關於／設定欄有
    return '<header class="top' + (brand ? "" : " sub") + '">' +
      (brand ? '<h1 class="brand">' + (isExtra ? "KTL" : '<button class="brand-btn" data-go="about" aria-label="' + esc(App.i18n.tr("aAbout")) + '">KTL</button>') + "</h1>" : "") +
      '<h2 class="ptitle">' + esc(view.title) + "</h2></header>";
  }

  // 新插入的內容：可點元素加上鍵盤焦點與角色；已在快取裡解碼好的圖片立刻顯示
  function enhance(root) {
    Array.prototype.forEach.call(root.querySelectorAll("[data-go]:not(button):not([tabindex])"), function (el) {
      el.setAttribute("tabindex", "0");
      el.setAttribute("role", "button");
    });
    Array.prototype.forEach.call(root.querySelectorAll("img.fade:not(.ok)"), function (im) {
      if (im.complete && im.naturalWidth) im.classList.add("ok");
    });
  }
  // 之後才載入完成的圖片淡入（load 事件不冒泡，用捕獲階段統一處理）
  document.addEventListener("load", function (e) {
    if (e.target.tagName === "IMG" && e.target.classList.contains("fade")) { e.target.classList.add("ok"); updateAllSbars(); }
  }, true);
  document.addEventListener("error", function (e) {
    if (e.target.tagName === "IMG" && e.target.classList.contains("fade")) e.target.classList.add("ok");
  }, true);

  function setScrolled(p) {
    var b = paneBody(p);
    p.el.classList.toggle("scrolled", !!b && b.scrollTop > 4);
  }
  // ---- 浮空捲軸：不佔版面，疊在內容右側，從標題列下方開始；捲動時出現、閒置淡出，電腦上可拖曳 ----
  var sbTimers = new WeakMap();
  function sbarOf(el) { return el.querySelector(":scope > .sbar"); }
  function updateSbar(el, show) {
    var bar = sbarOf(el), b = el.querySelector("main.body");
    if (!bar || !b) return;
    var pad = parseFloat(getComputedStyle(b).paddingTop) || 0; // 標題列佔的高度：捲軸從它下方開始
    var track = b.clientHeight - pad;
    var max = b.scrollHeight - b.clientHeight;
    if (max <= 1 || track <= 20) { bar.style.display = "none"; return; }
    bar.style.display = "";
    bar.style.top = pad + "px";
    bar.style.height = track + "px";
    var thumb = Math.max(36, track * b.clientHeight / b.scrollHeight);
    var i = bar.firstChild;
    i.style.height = thumb + "px";
    i.style.transform = "translateY(" + (b.scrollTop / max * (track - thumb)) + "px)";
    if (show) {
      bar.classList.add("on");
      clearTimeout(sbTimers.get(bar));
      sbTimers.set(bar, setTimeout(function () { if (!bar.classList.contains("drag")) bar.classList.remove("on"); }, 900));
    }
  }
  function updateAllSbars() {
    allPanes().forEach(function (p) { if (p.el.hasAttribute("data-active")) updateSbar(p.el, false); });
  }
  window.addEventListener("resize", updateAllSbars);

  // 捲動時切換標題列的毛玻璃狀態並更新浮空捲軸（scroll 不冒泡，用捕獲階段；只在狀態改變時動 class）
  document.addEventListener("scroll", function (e) {
    var b = e.target;
    if (!b.classList || !b.classList.contains("body")) return;
    var el = b.closest(".pane");
    if (!el) return;
    b._top = b.scrollTop;
    var on = b.scrollTop > 4;
    if (el.classList.contains("scrolled") !== on) el.classList.toggle("scrolled", on);
    updateSbar(el, true);
  }, { capture: true, passive: true });

  // 滑鼠拖曳捲軸滑塊
  document.addEventListener("pointerdown", function (e) {
    var i = e.target;
    if (!i.closest || e.pointerType === "touch") return;
    var bar = i.closest(".sbar");
    if (!bar || i.tagName !== "I") return;
    var el = bar.parentNode, b = el.querySelector("main.body");
    if (!b) return;
    e.preventDefault();
    var startY = e.clientY, startTop = b.scrollTop;
    var track = bar.clientHeight, thumb = i.offsetHeight;
    var ratio = (b.scrollHeight - b.clientHeight) / Math.max(1, track - thumb);
    bar.classList.add("drag", "on");
    var move = function (ev) { b.scrollTop = startTop + (ev.clientY - startY) * ratio; };
    var up = function () {
      bar.classList.remove("drag");
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      updateSbar(el, true);
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
  });

  // 繪製單一欄；view 為 null 表示清空
  function paint(p, view, mode, dir) {
    var prefs = App.prefs.data;
    var sig = view ? [view.key, prefs.lang, mode].join("|") : "";
    if (sig === p.sig) return;
    var same = view && p.key === view.key; // 只是換語言／縮放：保留捲動位置
    var prevSig = p.sig;
    stash(p);
    p.sig = sig;
    if (!view) {
      p.key = "";
      p.el.setAttribute("data-page", "other");
      p.el.classList.remove("scrolled");
      return;
    }
    p.key = view.key;
    p.el.setAttribute("data-page", view.page === "home" ? "home" : "other");
    var hit = p.cache.get(sig);
    if (hit) {
      p.cache.delete(sig);
      p.page.appendChild(hit.frag);
      p.want = hit.top; // 此時欄位還是 display:none，設 scrollTop 無效；等 show() 加上 data-active 後再還原
      return;
    }
    var oldSegs = [], prev = same && p.cache.get(prevSig); // 舊頁面剛被收進快取
    if (prev) {
      oldSegs = Array.prototype.slice.call(prev.frag.querySelectorAll(".seg"));
      if (oldSegs.length) p.cache.delete(prevSig); // 分段控制被拿去重用，舊快取不完整，丟掉（回來時重建）
    }
    p.page.innerHTML = headHtml(p, view, mode) + '<main class="body' + (view.cls ? " " + view.cls : "") + '"><div class="col">' + view.html + "</div></main>";
    // 設定頁換語言：分段控制的節點保留下來（只更新文字），滑塊動畫才不會被重繪打斷、重頭來過
    Array.prototype.forEach.call(p.page.querySelectorAll(".seg"), function (seg, i) {
      var old = oldSegs[i];
      if (!old || old.children.length !== seg.children.length) return;
      Array.prototype.forEach.call(seg.children, function (b, j) { old.children[j].textContent = b.textContent; });
      seg.parentNode.replaceChild(old, seg);
    });
    if (!quiet) p.page.querySelector(".col").classList.add("enter"); // 進場動畫只掛在新內容上
    enhance(p.page);
    var saved = scrolls[p.id + "|" + view.key];
    p.want = ((same || dir === "pop") && saved) ? saved : 0; // 同上：等欄位顯示後再還原
  }

  // ---- 換頁前先把新頁面的圖片載入並解碼好（最多等一小段時間），畫面出現時圖片已經在位 ----
  var decoded = {};
  var PRELOAD_MAX = 8, PRELOAD_WAIT = 280;
  function imgsOf(html, out) {
    var re = /<img src="([^"]+)"/g, m;
    while ((m = re.exec(html)) && out.length < PRELOAD_MAX) out.push(m[1].replace(/&amp;/g, "&"));
  }
  function pendingImages(s) {
    var cap = capacity(), L = App.router.count(s), list = [];
    for (var i = cap >= 2 ? Math.max(0, L - cap) : L - 1; i < L; i++) {
      var v = viewFor(i, s);
      if (v) imgsOf(v.html, list);
    }
    return list.filter(function (src) { return !decoded[src]; });
  }
  function waitImages(srcs, ms) {
    return new Promise(function (resolve) {
      var left = srcs.length, done = false;
      var finish = function () { if (!done) { done = true; resolve(); } };
      var timer = setTimeout(finish, ms);
      srcs.forEach(function (src) {
        var im = new Image();
        var ok = function () { decoded[src] = 1; if (--left === 0) { clearTimeout(timer); finish(); } };
        im.src = src;
        if (im.decode) im.decode().then(ok, ok); else { im.onload = ok; im.onerror = ok; }
      });
    });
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
    var over = last - first + 1 + (s.sheet ? 1 : 0) + (s.keep ? 1 : 0) - cap;
    if (s.sheet && over > 0) {
      var top = s.stack.length ? s.stack[0].type : "";
      if (wide && (top === "refs" || top === "club")) first = Math.min(last, first + over); // 從設定開啟的參考資料／社群頁要看得到，改蓋住最左欄
      else if (s.sheet === "about") first++; else last--;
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
      // 欄位已顯示，捲動位置此時才設得進去
      if (view && p.want != null) {
        paneBody(p).scrollTop = p.want;
        setScrolled(p);
        p.want = null;
      }
      p.el.classList.toggle("has-bar", !!view); // 每個可見欄都在底部列上方結束
    };
    panes.forEach(function (p, i) {
      show(p, i >= first && i <= last ? viewFor(i, s) : null);
    });
    show(extras.about, s.sheet === "about" ? App.views.about() : null);
    show(extras.settings, s.sheet === "settings" || s.keep ? App.views.settings() : null);
    if (bar !== barHtmlCache) {
      barHtmlCache = bar;
      barfix.innerHTML = bar;
      if (!quiet) barfix.firstElementChild.classList.add("enter");
      if (App.player && App.player.sync) App.player.sync();
    }
    if (before) flip(before);
    syncSeg();
    fitText();
    // 畫面上有影片按鈕：先在背景暖機 YouTube，點下去就能更快開始播放
    if (App.player && App.player.warm && document.querySelector("#app .pane[data-active] [data-play]")) App.player.warm();
    updateAllSbars();
    var hooks = afterRender.splice(0);
    hooks.forEach(function (f) { f(); });
  }
  var afterRender = [];

  // 分段按鈕的選中狀態以偏好設定為準：快取的頁面可能存著切換當下就地改過的舊狀態
  function syncSeg() {
    var d = App.prefs.data;
    Array.prototype.forEach.call(document.querySelectorAll(".seg button[data-set]"), function (b) {
      var kv = b.getAttribute("data-set"), j = kv.indexOf(":"), k = kv.slice(0, j), v = kv.slice(j + 1), on;
      if (k === "lang") on = d.lang === v;
      else if (k === "mirror") on = !!d.mirror === (v === "true");
      else if (k === "text") on = d.text === v || (v === "full" && d.text !== "less" && d.text !== "none");
      else return;
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  // 加入主畫面卡片：每句一行，太長就縮小字級（以倍率 --fit 表示，隨欄寬等比縮放），各語言行數一致
  function fitText() {
    // 影片按鈕標題：太寬（例如 8 個大寫字母）就縮小字級，一定放進一格
    Array.prototype.forEach.call(document.querySelectorAll(".video span"), function (s) {
      s.style.setProperty("--fit", "1");
      if (s.clientWidth > 0 && s.scrollWidth > s.clientWidth) s.style.setProperty("--fit", String(Math.max(0.5, Math.floor(s.clientWidth / s.scrollWidth * 100) / 100)));
    });
    // 固定大小的卡片（關於頁）：內容超出就縮小字級，直到放得下
    Array.prototype.forEach.call(document.querySelectorAll(".fixfit"), function (el) {
      var fits = function (f) { el.style.setProperty("--fit", String(f)); return el.clientHeight <= 0 || (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1); };
      var cap = 1;
      if (fits(cap)) return;
      var lo = 0.3, hi = cap; // 二分搜尋放得下的最大字級倍率（換行讓高度不是線性，不能直接按比例縮）
      for (var i = 0; i < 9; i++) { var mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
      el.style.setProperty("--fit", String(Math.floor(lo * 100) / 100));
    });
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

  var token = 0;
  var instantNext = false; // 跟手返回手勢已經把畫面滑好了，下一次繪製不再播轉場
  function render(opts) {
    var q = !!(opts && opts.quiet), noflip = !!(opts && opts.noflip);
    var dir = App.router.takeDirection();
    if (instantNext) { instantNext = false; dir = null; noflip = true; }
    var my = ++token;
    var go = function () {
      if (my !== token) return; // 等圖片期間又換頁了，只畫最新的
      quiet = q;
      run(dir, noflip);
    };
    // 單欄：先把圖載好再換頁，畫面一出現圖就在位；多欄：直接依原本的動畫進場（先等圖會讓欄位內容突然冒出來）
    var srcs = isWide() ? [] : pendingImages(App.router.state());
    if (srcs.length) waitImages(srcs, PRELOAD_WAIT).then(go); else go();
  }

  function run(dir, noflip) {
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
      doRender(dir, noflip);
    }
  }

  // ---- 窄螢幕的跟手返回手勢：頁面 1:1 跟著手指走，下面露出上一頁，可中途取消 ----
  var swipe = null;
  function backState(s) {
    if (s.sheet) return { stack: s.stack, sheet: null, q: s.q };
    var prev = App.router.previous(); // 與 router.back()（history.back）一致：回到真正的上一頁
    if (prev && !prev.keep) return prev;
    return { stack: s.stack.slice(0, -1), sheet: null, q: s.q };
  }
  function visiblePane(s) {
    if (s.sheet) return extras[s.sheet];
    return panes[App.router.count(s) - 1];
  }
  function swipeBegin() {
    if (!built || isWide()) return false;
    var s = App.router.state();
    var cur = visiblePane(s);
    var target = backState(s);
    var idx = App.router.count(target) - 1;
    var view = target.sheet ? App.views[target.sheet]() : viewFor(idx, target); // 上一頁可能是設定／關於
    if (!cur || !view) return false;
    var tp = target.sheet ? extras[target.sheet] : panes[idx];
    var sig = [view.key, App.prefs.data.lang, "n"].join("|");
    var under = document.createElement("section");
    under.className = "pane under";
    under.setAttribute("data-active", "");
    under.setAttribute("data-page", view.page === "home" ? "home" : "other");
    under.setAttribute("aria-hidden", "true");
    if (target.sheet) under.setAttribute("data-kind", target.sheet);
    var page = document.createElement("div");
    page.className = "page";
    under.appendChild(page);
    var top = 0;
    if (tp.sig === sig && tp.page.firstChild) { // 上一頁還掛在 DOM 上（例如設定頁蓋住的那頁）
      page.appendChild(cloneKids(tp.page));
      var tb = paneBody(tp); top = tb ? tb.scrollTop : 0;
    } else if (tp.cache.has(sig)) {
      var hit = tp.cache.get(sig);
      page.appendChild(hit.frag.cloneNode(true));
      top = hit.top;
    } else {
      page.innerHTML = headHtml(tp, view, "n") + '<main class="body' + (view.cls ? " " + view.cls : "") + '"><div class="col">' + view.html + "</div></main>";
      top = scrolls[tp.id + "|" + view.key] || 0;
    }
    under.classList.add("has-bar");
    document.getElementById("app").appendChild(under);
    var ub = under.querySelector("main.body");
    if (ub) ub.scrollTop = top;
    if (ub && ub.scrollTop > 4) under.classList.add("scrolled");
    Array.prototype.forEach.call(under.querySelectorAll("img.fade"), function (im) { im.classList.add("ok"); });
    cur.el.classList.add("swiping");
    swipe = { cur: cur.el, under: under, w: window.innerWidth };
    return true;
  }
  function cloneKids(node) {
    var f = document.createDocumentFragment();
    Array.prototype.forEach.call(node.childNodes, function (c) { f.appendChild(c.cloneNode(true)); });
    return f;
  }
  function swipeStyle(x) {
    var w = swipe.w, k = Math.max(0, Math.min(1, x / w));
    swipe.cur.style.transform = "translate3d(" + x + "px,0,0)";
    swipe.under.style.transform = "translate3d(" + (-0.3 * w * (1 - k)) + "px,0,0)";
    swipe.under.style.filter = "brightness(" + (0.7 + 0.3 * k) + ")";
  }
  function swipeMove(x) {
    if (!swipe) return;
    swipe.x = Math.max(0, x);
    swipeStyle(swipe.x);
  }
  function swipeEnd(commit, velocity) {
    if (!swipe) return;
    var sw = swipe, w = sw.w, x = sw.x || 0;
    var to = commit ? w : 0;
    var remain = Math.abs(to - x);
    var dur = Math.max(180, Math.min(420, remain / Math.max(0.6, Math.abs(velocity || 0)) ));
    var ease = springEasing();
    var k0 = x / w, k1 = commit ? 1 : 0;
    var opts = { duration: dur, easing: ease, fill: "forwards" };
    var a1, a2;
    try {
      a1 = sw.cur.animate([{ transform: "translate3d(" + x + "px,0,0)" }, { transform: "translate3d(" + to + "px,0,0)" }], opts);
      a2 = sw.under.animate([
        { transform: "translate3d(" + (-0.3 * w * (1 - k0)) + "px,0,0)", filter: "brightness(" + (0.7 + 0.3 * k0) + ")" },
        { transform: "translate3d(" + (-0.3 * w * (1 - k1)) + "px,0,0)", filter: "brightness(" + (0.7 + 0.3 * k1) + ")" }
      ], opts);
    } catch (e) { a1 = a2 = null; }
    var cleanup = function () {
      if (a1) a1.cancel();
      if (a2) a2.cancel();
      sw.cur.style.transform = "";
      sw.cur.classList.remove("swiping");
      sw.under.remove();
    };
    var finish = function () {
      if (!commit) { cleanup(); swipe = null; return; }
      // 畫面已經滑到上一頁：真正換頁時不再播轉場，畫好之後才移除暫時的上一頁
      afterRender.push(function () { cleanup(); });
      instantNext = true;
      swipe = null;
      App.router.back();
    };
    if (a1) a1.finished.then(finish, finish); else finish();
  }

  App.shell = {
    render: render, barState: barState, isWide: isWide, capacity: capacity, enhance: enhance,
    swipeBegin: swipeBegin, swipeMove: swipeMove, swipeEnd: swipeEnd
  };
})();
