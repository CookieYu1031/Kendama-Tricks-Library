// 啟動與事件：點擊委派、設定切換、搜尋輸入、初次繪製
(function () {
  var App = window.App;
  var R = App.router;

  var prevRight = null; // 打開設定前右欄的內容

  function act(v) {
    var s = R.state();
    var i = v.indexOf(":");
    var head = i < 0 ? v : v.slice(0, i);
    var rest = i < 0 ? "" : v.slice(i + 1);
    if (v === "home") R.go(R.HOME, "pop"); // 回主頁一律用「向右滑出」的返回轉場
    else if (v === "info" || v === "exam") R.go({ left: v, mid: null, right: null, q: s.q });
    else if (v === "search") {
      // 三欄：左欄回主頁、右欄清空；單欄：疊在目前頁面上
      var wide = App.shell.isWide();
      R.go({ left: wide ? "home" : s.left, mid: { type: "search" }, right: null, q: s.q });
    }
    else if (head === "tag") R.go({ left: s.left, mid: { type: "tag", id: rest }, right: null, q: s.q });
    else if (head === "level") {
      var p = rest.split(":");
      R.go({ left: "exam", mid: { type: "level", org: +p[0], level: +p[1] }, right: null, q: s.q });
    }
    else if (head === "trick") R.go({ left: s.left, mid: s.mid, right: { type: "trick", id: rest }, q: s.q });
    else if (v === "settings") {
      if (s.right && s.right.type === "settings") {
        // 再點一次設定：三欄時右欄回到打開設定前的內容（單欄時目前頁面已是設定，不動）
        if (App.shell.isWide()) R.go({ left: s.left, mid: s.mid, right: prevRight, q: s.q });
      } else {
        prevRight = s.right;
        R.go({ left: s.left, mid: s.mid, right: { type: "settings" }, q: s.q });
      }
    }
    else if (v === "back") R.back();
  }

  var langTimer = 0;
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("[data-go],[data-set]") : null;
    if (!t) return;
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
      if (key !== "mirror") {
        clearTimeout(langTimer);
        langTimer = setTimeout(function () { App.shell.render({ quiet: true }); }, 320);
      }
      return;
    }
    e.preventDefault();
    act(t.getAttribute("data-go"));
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
    if (e.key === "Enter" && e.target.classList && e.target.classList.contains("search-input")) e.target.blur();
  });

  document.addEventListener("gesturestart", function (e) { e.preventDefault(); });
  document.addEventListener("touchstart", function () {}, { passive: true });

  // 單欄：從螢幕左半邊向右滑 ＝ 返回（最左 24px 留給瀏覽器自己的邊緣返回手勢）
  var swipe = null;
  document.addEventListener("touchstart", function (e) {
    var t = e.touches[0];
    swipe = (e.touches.length === 1 && !App.shell.isWide() && t.clientX >= 24 && t.clientX <= window.innerWidth / 2)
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
  if (window.matchMedia) {
    var mq = window.matchMedia("(min-width: 1000px)");
    if (mq.addEventListener) mq.addEventListener("change", function () { App.shell.render(); });
    else if (mq.addListener) mq.addListener(function () { App.shell.render(); });
  }
  App.shell.render();
})();
