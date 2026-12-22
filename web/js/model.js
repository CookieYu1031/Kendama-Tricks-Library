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

  // 備註裡的 [[招式]] 或 [[顯示文字|招式]]：招式可寫 id、任何語言的名稱或別稱（不分大小寫）；對得到就變成可點的連結，對不到就只顯示文字
  function resolveTrick(ref) {
    var k = lc(ref).trim(), ts = K().tricks;
    if (!k) return "";
    if (Object.prototype.hasOwnProperty.call(ts, ref.trim())) return "trick:" + ref.trim();
    var hit = "";
    Object.keys(ts).some(function (id) {
      var t = ts[id];
      if ([t.tw, t.jp, t.en, t.cn, t.hk].concat(t.alias || []).some(function (n) { return n && lc(n).trim() === k; })) { hit = id; return true; }
      return false;
    });
    if (hit) return "trick:" + hit;
    var gs = K().grips || {};
    Object.keys(gs).some(function (id) {
      var g = gs[id];
      if (id === ref.trim() || [g.tw, g.jp, g.en].some(function (n) { return n && lc(n).trim() === k; })) { hit = "grip:" + id; return true; }
      return false;
    });
    return hit;
  }
  function linkNote(text, esc) {
    var out = "", last = 0, re = /\[\[([^\[\]]+?)\]\]/g, m;
    while ((m = re.exec(text))) {
      var bar = m[1].indexOf("|");
      var label = (bar >= 0 ? m[1].slice(0, bar) : m[1]).trim();
      var id = resolveTrick(bar >= 0 ? m[1].slice(bar + 1) : m[1]);
      out += esc(text.slice(last, m.index)) + (id ? '<a class="tlink" data-go="' + esc(id) + '">' + esc(label) + "</a>" : esc(label));
      last = re.lastIndex;
    }
    return out + esc(text.slice(last));
  }

  App.model = {
    linkNote: linkNote,
    listOf: listOf,
    hasTricks: function (areaId) { return listOf(areaId).length > 0; },
    search: search
  };
})();
