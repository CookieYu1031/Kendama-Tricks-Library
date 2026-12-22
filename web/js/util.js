// 共用小工具：HTML 轉義與取第一個非空字串
(function () {
  var MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  App.util = {
    esc: function (s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return MAP[c]; });
    },
    // 1×1 磚的名稱：中文 4 個字從中間換行（2＋2），其餘照常
    tileText: function (s) {
      s = String(s == null ? "" : s);
      return /^[\u3400-\u9fff]{4}$/.test(s) && document.documentElement.lang.indexOf("zh") === 0
        ? App.util.esc(s.slice(0, 2)) + "<br>" + App.util.esc(s.slice(2)) : App.util.esc(s);
    },
    pick: function () {
      for (var i = 0; i < arguments.length; i++) {
        var v = arguments[i];
        if (typeof v === "string" && v.trim() !== "") return v;
      }
      return "—";
    }
  };
})();
