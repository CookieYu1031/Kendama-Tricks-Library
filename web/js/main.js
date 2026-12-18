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

  var langTimer = 0;
  document.addEventListener("click", function (e) {
    // 播放器開著：只有底部列左邊的「×」能關閉（回到招式詳情）；點其他地方沒有作用
    if (App.player.isOpen()) {
      if (e.target.closest && e.target.closest('[data-go="closeplayer"]')) { e.preventDefault(); App.player.close(); }
      return;
    }
    var t = e.target.closest ? e.target.closest("[data-go],[data-set],[data-play],[data-install]") : null;
    // 關於／設定失焦即關閉：點在該欄以外的任何位置（有 data-go 的按鈕由 act 處理）
    var sh = R.state().sheet;
    var outside = sh && !(e.target.closest && e.target.closest('.pane[data-kind="' + sh + '"]'));
    if (outside && (!t || t.hasAttribute("data-play"))) R.closeSettings();
    if (!t) return;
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

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t.classList || !t.classList.contains("search-input")) return;
    var q = t.value;
    R.replaceQuery(q);
    var pane = t.closest(".pane");
    var box = pane && pane.querySelector(".results");
    if (box) box.innerHTML = App.views.search.results(q);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && App.player.isOpen()) { App.player.close(); return; }
    if (e.key === "Escape" && R.state().sheet) { R.closeSettings(); return; }
    if (e.key === "Enter" && e.target.classList && e.target.classList.contains("search-input")) e.target.blur();
  });

  document.addEventListener("gesturestart", function (e) { e.preventDefault(); });
  document.addEventListener("touchstart", function () {}, { passive: true });

  // 單欄：從螢幕左半邊向右滑 ＝ 返回（最左 24px 留給瀏覽器自己的邊緣返回手勢）
  var swipe = null;
  document.addEventListener("touchstart", function (e) {
    var t = e.touches[0];
    swipe = (e.touches.length === 1 && !App.player.isOpen() && !App.shell.isWide() && t.clientX >= 24 && t.clientX <= window.innerWidth / 2)
      ? { x: t.clientX, y: t.clientY, t: Date.now() } : null;
  }, { passive: true });
  document.addEventListener("touchcancel", function () { swipe = null; }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (!swipe) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - swipe.x;
    var dy = t.clientY - swipe.y;
    var fast = dx / Math.max(1, Date.now() - swipe.t) > 0.5; // px/ms
    swipe = null;
    if (dx < 70 || Math.abs(dy) > dx * 0.6 || !(dx > 110 || fast)) return;
    var st = App.shell.barState(R.state(), false);
    if (st.left === "back") R.back();
    else if (st.left === "home" && !st.leftDim) R.go(R.HOME, "pop");
  }, { passive: true });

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
})();
