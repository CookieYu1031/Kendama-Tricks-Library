// 路由：hash 與狀態互轉、欄位堆疊、站內歷史深度與換頁方向
// 狀態 { stack:[entry…], sheet:null|"settings"|"about", q }；sheet 是額外一欄：關於加在最左、設定加在最右；第 0 欄（主頁）永遠存在，stack[i] 是第 i+1 欄
// entry：{type:"tag",id} | {type:"search"} | {type:"exam"} | {type:"info"} | {type:"grips"} | {type:"refs"} | {type:"club"} | {type:"grip",id} | {type:"level",org,level} | {type:"sub",org,level,sub} | {type:"trick",id}
(function () {
  var HOME = { stack: [], sheet: null, q: "" };
  var LIST = { tag: 1, search: 1, exam: 1, info: 1, grips: 1, refs: 1, club: 1 };
  var depth = 0;
  var sheetDepth = -1; // 打開設定時的歷史深度；關閉時若仍在這一層就直接 history.back()
  var direction = null;

  var dec = function (s) {
    try { return decodeURIComponent(s); } catch (e) { return s; }
  };
  var has = function (obj, key) {
    return !!obj && Object.prototype.hasOwnProperty.call(obj, key);
  };

  // 單一 entry 的解析與驗證；無效回傳 null
  function parseEntry(str) {
    var K = window.KTAP || {};
    var p = str.split(":").map(dec);
    if (p[0] === "search") return { type: "search" };
    if (p[0] === "exam") return { type: "exam" };
    if (p[0] === "info") return { type: "info" };
    if (p[0] === "grips") return { type: "grips" };
    if (p[0] === "refs") return { type: "refs" };
    if (p[0] === "club") return { type: "club" };
    if (p[0] === "grip" && has(K.grips, p[1])) return { type: "grip", id: p[1] };
    if (p[0] === "tag" && has(K.areas, p[1])) return { type: "tag", id: p[1] };
    if (p[0] === "trick" && has(K.tricks, p[1])) return { type: "trick", id: p[1] };
    if (p[0] === "level") {
      var o = Number(p[1]), l = Number(p[2]);
      var org = K.exams && K.exams[o];
      if (p[1] !== "" && p[2] !== "" && Number.isInteger(o) && Number.isInteger(l) &&
          org && org.levels && org.levels[l]) {
        return { type: "level", org: o, level: l };
      }
    }
    if (p[0] === "sub") { // 選單型級別（例如 SLC）底下的某個區段（No.1…）
      var o2 = Number(p[1]), l2 = Number(p[2]), s2 = Number(p[3]);
      var lv = K.exams && K.exams[o2] && K.exams[o2].levels && K.exams[o2].levels[l2];
      if (p[1] !== "" && p[2] !== "" && p[3] !== "" && Number.isInteger(o2) && Number.isInteger(l2) && Number.isInteger(s2) &&
          lv && lv.menu && lv.sections && lv.sections[s2]) {
        return { type: "sub", org: o2, level: l2, sub: s2 };
      }
    }
    return null;
  }

  // 這個 entry 能不能接在 prev 後面（prev 為 null 代表第 2 欄）
  function fits(e, prev) {
    if (!prev) return !!LIST[e.type];
    if (prev.type === "tag" || prev.type === "search" || prev.type === "trick" || prev.type === "grip") return e.type === "trick" || e.type === "grip"; // 延伸招式／備註裡的手勢連結一路向右加欄
    if (prev.type === "grips") return e.type === "grip";
    if (prev.type === "club") return e.type === "refs"; // 從設定開啟時，社群與參考資料可並排：社群永遠在左、參考資料在右
    if (prev.type === "exam") return e.type === "level";
    if (prev.type === "level") {
      var lv = (window.KTAP.exams[prev.org] || {}).levels[prev.level];
      return lv && lv.menu ? (e.type === "sub" && e.org === prev.org && e.level === prev.level) : e.type === "trick";
    }
    if (prev.type === "sub") return e.type === "trick";
    return false;
  }

  // 從 location.hash 解析並驗證，每次重算
  function state(hash) {
    var s = { stack: [], sheet: null, q: "", keep: false };
    var raw = String(hash == null ? location.hash : hash || "").replace(/^#/, "");
    if (!raw) return s;
    raw.split("&").forEach(function (pair) {
      var i = pair.indexOf("=");
      if (i < 0) return;
      var k = pair.slice(0, i);
      var v = pair.slice(i + 1);
      if (k === "p") {
        v.split("/").forEach(function (part) {
          if (!part) return;
          var e = parseEntry(part);
          var prev = s.stack.length ? s.stack[s.stack.length - 1] : null;
          if (e && fits(e, prev) && !s._cut) s.stack.push(e);
          else s._cut = true;
        });
        delete s._cut;
      } else if (k === "sheet") {
        if (v === "settings" || v === "about") s.sheet = v;
      } else if (k === "q") {
        s.q = dec(v);
      } else if (k === "keep") {
        s.keep = v === "1";
      }
    });
    // keep＝關於開在最右、設定也保持開啟；只在「關於＋最左為社群／參考資料」時成立
    if (s.keep && !(s.sheet === "about" && s.stack.length && (s.stack[0].type === "refs" || s.stack[0].type === "club"))) s.keep = false;
    return s;
  }

  function encEntry(e) {
    var x = encodeURIComponent;
    if (e.type === "tag" || e.type === "trick" || e.type === "grip") return e.type + ":" + x(e.id);
    if (e.type === "level") return "level:" + e.org + ":" + e.level;
    if (e.type === "sub") return "sub:" + e.org + ":" + e.level + ":" + e.sub;
    return e.type;
  }

  // 狀態轉 hash（預設值省略，全預設為 "#"）
  function enc(s) {
    var out = [];
    if (s.stack && s.stack.length) out.push("p=" + s.stack.map(encEntry).join("/"));
    if (s.sheet) out.push("sheet=" + s.sheet);
    if (s.keep) out.push("keep=1");
    if (s.q) out.push("q=" + encodeURIComponent(s.q));
    return "#" + out.join("&");
  }

  // 欄位總數（含主頁）
  function count(s) { return 1 + s.stack.length; }

  function strip(h) { return String(h || "").replace(/^#/, ""); }

  function sameStack(a, b) {
    return a.stack.length === b.stack.length && a.stack.every(function (e, i) {
      return encEntry(e) === encEntry(b.stack[i]);
    });
  }

  // 單欄時畫面上實際看到的那一頁（設定／關於優先，否則最右一欄，沒有就是主頁）
  function visible(s) {
    if (s.sheet) return "sheet:" + s.sheet;
    return s.stack.length ? encEntry(s.stack[s.stack.length - 1]) : "home";
  }

  // 單欄：要開的頁面已在站內歷史裡 → 退回那一筆，中間的頁面一併關閉（避免設定→社群→設定→社群 返回時兩頁來回）
  function rewind(next) {
    var sh = window.App.shell;
    if (!(sh && sh.isWide) || sh.isWide()) return false;
    var key = visible(next);
    for (var d = depth - 1; d >= 0; d--) {
      if (hist[d] == null || visible(state(hist[d])) !== key) continue;
      if (state(hist[d]).sheet) { // 退到設定／關於：關閉時要能 history.back() 回到開設定前那一頁
        var k = d;
        while (k > 0 && hist[k - 1] != null && state(hist[k - 1]).sheet) k--;
        sheetDepth = k;
      }
      if (next.q !== state(hist[d]).q) pendingQ = next.q;
      direction = "pop";
      history.go(d - depth);
      return true;
    }
    return false;
  }

  function go(next, dir) {
    var target = enc(next);
    if (strip(target) === strip(location.hash)) return;
    if (rewind(next)) return;
    var cur = state();
    if (dir) direction = dir;
    else if (sameStack(cur, next)) direction = cur.sheet === next.sheet ? null : (next.sheet ? "push" : "pop"); // 關於／設定與一般頁面相同
    else direction = count(next) < count(cur) ? "pop" : "push";
    if (next.sheet && !cur.sheet) sheetDepth = depth + 1;
    location.hash = target;
  }

  function closeSettings() {
    var s = state();
    if (!s.sheet) return;
    if (s.sheet === "about" && s.keep) { go({ stack: s.stack, sheet: "settings", q: s.q }); return; } // 關閉關於，回到保持開啟的設定
    if (sheetDepth > 0 && depth === sheetDepth) {
      direction = "pop";
      history.back();
      return;
    }
    go({ stack: s.stack, sheet: null, q: s.q });
  }

  function back() {
    var s = state();
    if (s.sheet) { closeSettings(); return; }
    if (depth > 0) {
      direction = "pop";
      history.back();
      return;
    }
    go({ stack: s.stack.slice(0, -1), sheet: null, q: s.q }, "pop");
  }

  function takeDirection() {
    var d = direction;
    direction = null;
    return d;
  }

  function replaceQuery(q) {
    var s = state();
    s.q = q;
    history.replaceState({ depth: depth }, "", enc(s));
    hist[depth] = location.hash;
  }

  try { history.scrollRestoration = "manual"; } catch (e) {}
  history.replaceState({ depth: 0 }, "");
  // 記住每一層歷史的 hash：跟手返回手勢要預覽「真正會回到的那一頁」（例如設定→社群，返回是設定，不是主頁）
  // hist[d]：第 d 層歷史的 hash（重新整理後會遺失，只影響返回預覽與單欄去重）
  var hist = [location.hash], pendingQ = null;
  window.addEventListener("popstate", function (e) {
    if (e.state) depth = e.state.depth;
    else { history.replaceState({ depth: ++depth }, ""); hist.length = depth; }
    if (pendingQ != null) { // 去重退回的那一頁帶著舊的搜尋字，換成目前的
      var s = state();
      s.q = pendingQ;
      pendingQ = null;
      history.replaceState({ depth: depth }, "", enc(s));
    }
    hist[depth] = location.hash;
  });
  function previous() { return depth > 0 && hist[depth - 1] != null ? state(hist[depth - 1]) : null; }

  window.App.router = {
    HOME: HOME,
    state: state,
    enc: enc,
    go: go,
    back: back,
    closeSettings: closeSettings,
    count: count,
    takeDirection: takeDirection,
    previous: previous,
    replaceQuery: replaceQuery
  };
})();
