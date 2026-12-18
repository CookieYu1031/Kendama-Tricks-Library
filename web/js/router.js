// 路由：hash 與狀態互轉、頁面堆疊、站內歷史深度與換頁方向
(function () {
  var HOME = { left: "home", mid: null, right: null, q: "" };
  var depth = 0;
  var direction = null;

  var dec = function (s) {
    try { return decodeURIComponent(s); } catch (e) { return s; }
  };
  var has = function (obj, key) {
    return !!obj && Object.prototype.hasOwnProperty.call(obj, key);
  };

  // 從 location.hash 解析並驗證，每次重算
  function state() {
    var K = window.KTAP || {};
    var s = { left: "home", mid: null, right: null, q: "" };
    var raw = String(location.hash || "").replace(/^#/, "");
    if (!raw) return s;
    raw.split("&").forEach(function (pair) {
      var i = pair.indexOf("=");
      if (i < 0) return;
      var k = pair.slice(0, i);
      var v = pair.slice(i + 1);
      if (k === "left") {
        v = dec(v);
        if (v === "info" || v === "exam") s.left = v;
      } else if (k === "mid") {
        var p = v.split(":").map(dec);
        if (p[0] === "search") {
          s.mid = { type: "search" };
        } else if (p[0] === "tag" && has(K.areas, p[1])) {
          s.mid = { type: "tag", id: p[1] };
        } else if (p[0] === "level") {
          var o = Number(p[1]), l = Number(p[2]);
          var org = K.exams && K.exams[o];
          if (p[1] !== "" && p[2] !== "" && Number.isInteger(o) && Number.isInteger(l) &&
              org && org.levels && org.levels[l]) {
            s.mid = { type: "level", org: o, level: l };
          }
        }
      } else if (k === "right") {
        var r = v.split(":").map(dec);
        if (r[0] === "settings") s.right = { type: "settings" };
        else if (r[0] === "trick" && has(K.tricks, r[1])) s.right = { type: "trick", id: r[1] };
      } else if (k === "q") {
        s.q = dec(v);
      }
    });
    return s;
  }

  // 狀態轉 hash（預設值省略，全預設為 "#"）
  function enc(s) {
    var e = encodeURIComponent;
    var out = [];
    if (s.left && s.left !== "home") out.push("left=" + e(s.left));
    var m = s.mid;
    if (m) {
      if (m.type === "search") out.push("mid=search");
      else if (m.type === "tag") out.push("mid=tag:" + e(m.id));
      else if (m.type === "level") out.push("mid=level:" + m.org + ":" + m.level);
    }
    var r = s.right;
    if (r) {
      if (r.type === "settings") out.push("right=settings");
      else if (r.type === "trick") out.push("right=trick:" + e(r.id));
    }
    if (s.q) out.push("q=" + e(s.q));
    return "#" + out.join("&");
  }

  function layers(s) {
    var a = ["left"];
    if (s.mid) a.push("mid");
    if (s.right) a.push("right");
    return a;
  }

  function strip(h) { return String(h || "").replace(/^#/, ""); }

  function go(next, dir) {
    var target = enc(next);
    if (strip(target) === strip(location.hash)) return;
    direction = dir || (layers(next).length < layers(state()).length ? "pop" : "push");
    location.hash = target;
  }

  function back() {
    if (depth > 0) {
      direction = "pop";
      history.back();
      return;
    }
    var s = state();
    var next = { left: s.left, mid: s.mid, right: s.right, q: s.q };
    if (next.right) next.right = null;
    else if (next.mid) next.mid = null;
    else next.left = "home";
    go(next, "pop");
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
  }

  try { history.scrollRestoration = "manual"; } catch (e) {}
  history.replaceState({ depth: 0 }, "");
  window.addEventListener("popstate", function (e) {
    if (e.state) depth = e.state.depth;
    else history.replaceState({ depth: ++depth }, "");
  });

  window.App.router = {
    HOME: HOME,
    state: state,
    enc: enc,
    go: go,
    back: back,
    layers: layers,
    takeDirection: takeDirection,
    replaceQuery: replaceQuery
  };
})();
