// 共用小工具：HTML 轉義與取第一個非空字串
(function () {
  var MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  App.util = {
    esc: function (s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return MAP[c]; });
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
