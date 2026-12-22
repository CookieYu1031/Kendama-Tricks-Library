// 啟動與事件：點擊委派、設定切換、搜尋輸入、初次繪製
(function () {
  var App = window.App;
  var R = App.router;

  // srcIdx：點擊發生在第幾欄（0＝主頁）；新內容開在它的右邊一欄
  function act(v, srcIdx) {
    var s = R.state();
    var i = v.indexOf(":");
    var head = i < 0 ? v : v.slice(0, i);
    var rest = i < 0 ? "" : v.slice(i + 1);
    var mk = function (stack) { return { stack: stack, sheet: null, q: s.q }; };
    if (v === "home") R.go(R.HOME, "pop"); // 回主頁一律用「向右滑出」的返回轉場
    else if (v === "info" || v === "exam" || v === "search") R.go(mk([{ type: v }]));
    else if (head === "tag") R.go(mk([{ type: "tag", id: rest }]));
    else if (head === "level") {
      var p = rest.split(":");
      R.go(mk([{ type: "exam" }, { type: "level", org: +p[0], level: +p[1] }]));
    }
    else if (head === "sub") {
      var q = rest.split(":");
      R.go(mk([{ type: "exam" }, { type: "level", org: +q[0], level: +q[1] }, { type: "sub", org: +q[0], level: +q[1], sub: +q[2] }]));
    }
    else if (head === "trick") {
      var c = Math.max(0, srcIdx || 0);
      var base = s.stack.slice(0, c);
      R.go(mk(base.concat([{ type: "trick", id: rest }])));
    }
    else if (v === "settings" || v === "about") {
      // 再點一次關閉；開另一個時直接換（點到別欄＝原本那欄失焦）
      if (s.sheet === v) R.closeSettings();
      else R.go({ stack: s.stack, sheet: v, q: s.q });
    }
    else if (v === "closeset") R.closeSettings();
    else if (v === "back") R.back();
  }

  // 加入主畫面：Chrome 會送出 beforeinstallprompt（可直接呼叫安裝）；Safari 沒有這個 API，改開分享頁讓使用者選「加入主畫面」
  var installEvt = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEvt = e; });
  window.addEventListener("appinstalled", function () { installEvt = null; });
  function install() {
    if (installEvt) {
      var ev = installEvt;
      installEvt = null;
      ev.prompt();
      return;
    }
    if (navigator.share) navigator.share({ title: "KTL", url: location.origin + location.pathname }).catch(function () {});
  }

  // 外部連結：先跳出確認視窗（顯示網址、「前往」按鈕、右上「×」），不直接離開
  var linkDlg = null;
  function closeLink() { if (linkDlg) { linkDlg.remove(); linkDlg = null; } }
  function openLink(url) {
    if (!url) return;
    closeLink();
    var tr = App.i18n.tr, esc = App.util.esc;
    var d = document.createElement("div");
    d.className = "dlg";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-modal", "true");
    d.innerHTML = '<div class="dlg-card"><button type="button" class="dlg-x" data-dlg="close" aria-label="' + esc(tr("linkClose")) + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg></button>' +
      '<p class="dlg-t">' + esc(tr("linkTitle")) + '</p><p class="dlg-url">' + esc(url) + '</p>' +
      '<a class="dlg-go" data-dlg="go" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(tr("linkGo")) + '</a></div>';
    // 視窗內的點擊不要傳到全域委派（以免誤關設定欄或觸發其他動作）
    d.addEventListener("click", function (e) {
      e.stopPropagation();
      var a = e.target.closest ? e.target.closest("[data-dlg]") : null;
      if (e.target === d || (a && a.getAttribute("data-dlg") === "close") || (a && a.getAttribute("data-dlg") === "go")) closeLink();
    });
    document.body.appendChild(d);
    linkDlg = d;
    d.querySelector(".dlg-go").focus();
  }

  var langTimer = 0;
  document.addEventListener("click", function (e) {
    // 播放器開著：只有底部列左邊的「×」能關閉（回到招式詳情）；點其他地方沒有作用
    if (App.player.isOpen()) {
      if (e.target.closest && e.target.closest('[data-go="closeplayer"]')) { e.preventDefault(); App.player.close(); }
      return;
    }
    var t = e.target.closest ? e.target.closest("[data-go],[data-set],[data-play],[data-install],[data-link]") : null;
    // 關於／設定失焦即關閉：點在該欄以外的任何位置（有 data-go 的按鈕由 act 處理）
    var sh = R.state().sheet;
    var outside = sh && !(e.target.closest && e.target.closest('.pane[data-kind="' + sh + '"]'));
    if (outside && (!t || t.hasAttribute("data-play"))) R.closeSettings();
    if (!t) return;
    if (t.hasAttribute("data-link")) { e.preventDefault(); openLink(App.links.resolve(t.getAttribute("data-link"))); return; }
    if (t.hasAttribute("data-install")) { e.preventDefault(); install(); return; }
    if (t.hasAttribute("data-play")) { e.preventDefault(); App.player.open(t.getAttribute("data-play")); return; }
    if (t.hasAttribute("data-set")) {
      var kv = t.getAttribute("data-set");
      var j = kv.indexOf(":");
      var key = kv.slice(0, j);
      var val = kv.slice(j + 1);
      App.prefs.set(key, key === "mirror" ? val === "true" : val);
      App.prefs.apply();
      /* 先就地更新選中狀態，讓分段控制的滑塊有動畫；語言要換字，等滑塊滑完再重繪 */
      var group = t.parentNode;
      if (group) Array.prototype.forEach.call(group.children, function (b) {
        b.setAttribute("aria-pressed", b === t ? "true" : "false");
      });
      if (key === "lang") {
        clearTimeout(langTimer);
        langTimer = setTimeout(function () { App.shell.render({ quiet: true }); App.player.repaint(); }, 320);
      }
      return;
    }
    e.preventDefault();
    var pane = t.closest(".pane[data-idx]");
    act(t.getAttribute("data-go"), pane ? +pane.getAttribute("data-idx") : 0);
  });

  // 搜尋：注音／日文輸入組字中不重畫，組完字或停頓 120ms 後才更新結果
  var searchTimer = 0;
  function runSearch(t) {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      var q = t.value;
      R.replaceQuery(q);
      var pane = t.closest(".pane");
      var box = pane && pane.querySelector(".results");
      if (box) { box.innerHTML = App.views.search.results(q); App.shell.enhance(box); }
    }, 120);
  }
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t.classList || !t.classList.contains("search-input")) return;
    if (e.isComposing) return;
    runSearch(t);
  });
  document.addEventListener("compositionend", function (e) {
    var t = e.target;
    if (t.classList && t.classList.contains("search-input")) runSearch(t);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && linkDlg) { closeLink(); return; }
    if (e.key === "Escape" && App.player.isOpen()) { App.player.close(); return; }
    if (e.key === "Escape" && R.state().sheet) { R.closeSettings(); return; }
    if (e.key === "Enter" && e.target.classList && e.target.classList.contains("search-input")) { e.target.blur(); return; }
    // 鍵盤：卡片等非按鈕的可點元素也能用 Enter／空白鍵開啟
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("[data-go]:not(button)")) {
      e.preventDefault();
      e.target.click();
    }
  });

  document.addEventListener("gesturestart", function (e) { e.preventDefault(); });
  document.addEventListener("touchstart", function () {}, { passive: true });

  // 單欄：從螢幕左半邊向右滑 ＝ 返回。頁面跟著手指 1:1 移動、露出上一頁，放手時依距離或速度決定完成或取消
  // （最左 24px 留給瀏覽器自己的邊緣返回手勢）
  var sw = null;
  document.addEventListener("touchstart", function (e) {
    var t = e.touches[0];
    sw = null;
    if (e.touches.length !== 1 || App.player.isOpen() || App.shell.isWide()) return;
    if (t.clientX < 24 || t.clientX > window.innerWidth / 2) return;
    if (e.target.closest && e.target.closest("input, .range, [data-no-swipe]")) return;
    var st = App.shell.barState(R.state(), false);
    if (!(st.left === "back" || (st.left === "home" && !st.leftDim))) return;
    sw = { x: t.clientX, y: t.clientY, on: false, lx: t.clientX, lt: e.timeStamp, v: 0 };
  }, { passive: true });
  document.addEventListener("touchmove", function (e) {
    if (!sw) return;
    var t = e.touches[0];
    var dx = t.clientX - sw.x, dy = t.clientY - sw.y;
    if (!sw.on) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (dx <= 0 || Math.abs(dy) > dx * 0.8 || !App.shell.swipeBegin()) { sw = null; return; }
      sw.on = true;
      sw.x = t.clientX; // 從判定開始的位置起算，頁面不會突然跳一段
    }
    e.preventDefault();
    var dt = e.timeStamp - sw.lt;
    if (dt > 0) sw.v = 0.7 * ((t.clientX - sw.lx) / dt) + 0.3 * sw.v;
    sw.lx = t.clientX; sw.lt = e.timeStamp;
    App.shell.swipeMove(t.clientX - sw.x);
  }, { passive: false });
  function swipeStop(e, cancel) {
    if (!sw) return;
    var g = sw; sw = null;
    if (!g.on) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - g.x;
    if (e.timeStamp - g.lt > 80) g.v = 0; // 停住一下才放手：不算甩
    var commit = !cancel && (dx > window.innerWidth * 0.4 || (g.v > 0.35 && dx > 20));
    App.shell.swipeEnd(commit, g.v);
  }
  document.addEventListener("touchend", function (e) { swipeStop(e, false); }, { passive: true });
  document.addEventListener("touchcancel", function (e) { swipeStop(e, true); }, { passive: true });

  App.prefs.apply();
  window.addEventListener("hashchange", function () { App.shell.render(); });
  // 視窗大小改變導致可容納欄數變動時，重排（不播進場動畫）
  var lastCap = App.shell.capacity();
  window.addEventListener("resize", function () {
    var c = App.shell.capacity();
    if (c !== lastCap) { lastCap = c; App.shell.render({ quiet: true, noflip: true }); }
    App.player.layout();
  });
  App.shell.render();
  if (window.ktlSplash) window.ktlSplash.done();

  // 打包後的版本（dist/）才註冊離線快取；開發時直接開 web/ 不受快取影響
  if ("serviceWorker" in navigator && document.documentElement.hasAttribute("data-sw") && location.protocol !== "file:") {
    var hadController = !!navigator.serviceWorker.controller; // 第一次安裝不需要重整
    var reloaded = false;
    // 新版接管後立刻重新載入，主畫面版本不會停在舊快取；正在看影片時等關閉影片再換，避免打斷
    var applyUpdate = function () {
      if (reloaded) return;
      if (App.player.isOpen()) { setTimeout(applyUpdate, 1000); return; }
      reloaded = true;
      location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", function () { if (hadController) applyUpdate(); });
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").then(function (reg) {
        // 從背景回到前景（例如重新打開主畫面 App）時主動檢查有沒有新版
        document.addEventListener("visibilitychange", function () { if (!document.hidden) reg.update().catch(function () {}); });
      }).catch(function () {});
    });
  }
})();
