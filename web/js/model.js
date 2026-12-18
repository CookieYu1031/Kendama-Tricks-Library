// 資料查詢：部位招式清單、是否有招式、搜尋
(function () {
  function K() { return window.KTAP || { areas: {}, tricks: {} }; }
  var SECS = ["ken", "tama", "string"];

  function listOf(areaId) {
    var a = K().areas[areaId];
    var out = [];
    if (!a || !a.sections) return out;
    SECS.forEach(function (s) { (a.sections[s] || []).forEach(function (id) { out.push(id); }); });
    return out;
  }

  // 每招所屬的類型標籤（延伸招算在基礎招的類型裡）
  function typeLabels() {
    var map = {}, k = K();
    Object.keys(k.areas).forEach(function (aid) {
      if (aid.indexOf("type-") !== 0) return;
      var a = k.areas[aid];
      var label = [a.tw, a.jp, a.en].filter(Boolean).join("\n").toLowerCase();
      listOf(aid).forEach(function (tid) {
        var t = k.tricks[tid];
        var ids = [tid].concat((t && t.ext) || []);
        ids.forEach(function (x) { (map[x] = map[x] || []).push(label); });
      });
    });
    return map;
  }

  function lc(s) { return String(s == null ? "" : s).toLowerCase(); }

  function search(q) {
    var k = K(), ids = Object.keys(k.tricks);
    var words = String(q || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return ids;
    var types = null;
    return ids.filter(function (id) {
      var t = k.tricks[id];
      return words.every(function (w) {
        if (w.charAt(0) === "#") {
          var term = w.slice(1);
          if (!term) return true;
          if ((t.tags || []).some(function (g) { return lc(g).indexOf(term) >= 0; })) return true;
          types = types || typeLabels();
          return (types[id] || []).some(function (l) { return l.indexOf(term) >= 0; });
        }
        var fields = [id, t.tw, t.jp, t.en, t.cn, t.hk].concat(t.alias || []);
        return fields.some(function (f) { return lc(f).indexOf(w) >= 0; });
      });
    });
  }

  App.model = {
    listOf: listOf,
    hasTricks: function (areaId) { return listOf(areaId).length > 0; },
    search: search
  };
})();
