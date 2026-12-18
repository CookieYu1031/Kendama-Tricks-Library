// 啟動與事件：點擊委派、設定切換、搜尋輸入、初次繪製
(function () {
  var App = window.App;
  var R = App.router;

  function act(v) {
    var s = R.state();
    var i = v.indexOf(":");
    var head = i < 0 ? v : v.slice(0, i);
    var rest = i < 0 ? "" : v.slice(i + 1);
    if (v === "home") R.go(R.HOME);
    else if (v === "info" || v === "exam") R.go({ left: v, mid: null, right: null, q: s.q });
    else if (v === "search") R.go({ left: s.left, mid: { type: "search" }, right: null, q: s.q });
    else if (head === "tag") R.go({ left: s.left, mid: { type: "tag", id: rest }, right: null, q: s.q });
    else if (head === "level") {
      var p = rest.split(":");
      R.go({ left: "exam", mid: { type: "level", org: +p[0], level: +p[1] }, right: null, q: s.q });
    }
    else if (head === "trick") R.go({ left: s.left, mid: s.mid, right: { type: "trick", id: rest }, q: s.q });
    else if (v === "settings") R.go({ left: s.left, mid: s.mid, right: { type: "settings" }, q: s.q });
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

  App.prefs.apply();
  window.addEventListener("hashchange", function () { App.shell.render(); });
  if (window.matchMedia) {
    var mq = window.matchMedia("(min-width: 1000px)");
    if (mq.addEventListener) mq.addEventListener("change", function () { App.shell.render(); });
    else if (mq.addListener) mq.addListener(function () { App.shell.render(); });
  }
  App.shell.render();
})();
