// 影片播放器：YouTube 內嵌（IFrame API）、左右鏡像、變速（0.25–2）。
// 版型三種：wide＝寬螢幕彈出層、控制列在底部工具欄旁；portrait＝手機直向；land＝手機橫向專屬介面（工具欄隱藏，右上角 ×）
(function () {
  var App = window.App;
  var RATES = [0.25, 0.5, 0.75, 1, 1.5, 2];
  var root = document.documentElement;
  var el = null, yt = null, opened = false, rate = 1, flipped = false;
  var queue = [], loading = false;

  function videoId(url) {
    var u;
    try { u = new URL(String(url)); } catch (e) { return null; }
    var h = u.hostname.toLowerCase().replace(/^www\.|^m\./, "");
    var id = "";
    if (h === "youtu.be") id = u.pathname.split("/")[1] || "";
    else if (h === "youtube.com" || h === "music.youtube.com") {
      var m = u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/);
      id = m ? m[1] : (u.searchParams.get("v") || "");
    }
    return /^[\w-]{11}$/.test(id) ? id : null;
  }

  function loadApi(cb) {
    if (window.YT && window.YT.Player) return cb();
    queue.push(cb);
    if (loading) return;
    loading = true;
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (prev) prev();
      queue.splice(0).forEach(function (f) { f(); });
    };
    var s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  }

  // 寬高任一小於 500px 的裝置只能用直向單欄；橫向時主畫面鎖住，只有影片可用專屬橫向介面
  function locked() {
    var W = window.innerWidth, H = window.innerHeight;
    return Math.min(W, H) < 500 && W > H;
  }
  // 手機橫向只允許「逆時針倒過來」那一面（原本的左側變成底側）：angle 90（舊版為 window.orientation 90）
  function wrongSide() {
    if (!locked()) return false;
    var a = window.screen && window.screen.orientation && typeof window.screen.orientation.angle === "number"
      ? window.screen.orientation.angle : window.orientation;
    if (typeof a !== "number") return false;
    a = ((a % 360) + 360) % 360;
    return a === 270;
  }
  function mode() {
    if (locked()) return "land";
    return App.shell.capacity() >= 2 ? "wide" : "portrait";
  }

  var curMode = "";
  function layout() {
    var lk = locked();
    if (lk) root.setAttribute("data-lock", ""); else root.removeAttribute("data-lock");
    if (!el) return;
    var m = mode();
    el.setAttribute("data-mode", m);
    if (m !== curMode) { curMode = m; App.shell.render({ quiet: true, noflip: true }); } // 底部列依版型換成播放控制列／隱藏
    el.setAttribute("data-lefty", App.prefs.data.mirror ? "1" : "0");
    el.toggleAttribute("data-wrong", wrongSide());
    // iOS 獨立視窗橫向時，版面寬度會少掉瀏海那側的安全區，造成置中偏移；把偏移量補回來，讓影片在整個螢幕寬度下置中
    var diff = Math.max(window.screen.width, window.screen.height) - window.innerWidth;
    el.style.setProperty("--shift", (m === "land" && diff > 0 && diff <= 120 ? diff : 0) + "px");
    // 版型改變（旋轉、縮放）後，讓 YouTube 播放器依新的框重新排版
    if (yt && yt.setSize) {
      setTimeout(function () {
        var b = el && el.querySelector(".pl-box");
        if (b && yt && yt.setSize) { try { yt.setSize(b.clientWidth, b.clientHeight); } catch (e) {} }
      }, 150);
    }
  }

  function rangeHtml() {
    return '<input class="pl-range" type="range" min="0" max="' + (RATES.length - 1) + '" step="1" value="' + RATES.indexOf(rate) +
      '" aria-label="' + App.util.esc(App.i18n.tr("pSpeed")) + '">';
  }

  // 把目前的速度與鏡像狀態同步到所有控制元件（底部列與橫向側欄各有一組）與影片
  function sync() {
    var idx = RATES.indexOf(rate);
    Array.prototype.forEach.call(document.querySelectorAll("input.pl-range"), function (i) {
      i.value = String(idx);
      i.style.setProperty("--pn", String(idx / (RATES.length - 1)));
    });
    Array.prototype.forEach.call(document.querySelectorAll(".pl-rate"), function (o) { o.textContent = rate + "×"; });
    Array.prototype.forEach.call(document.querySelectorAll("[data-pl-flip]"), function (b) {
      b.classList.toggle("on", flipped);
      b.setAttribute("aria-pressed", String(flipped));
    });
    var v = el && el.querySelector(".pl-video");
    if (v) v.classList.toggle("flipped", flipped);
    if (yt && yt.setPlaybackRate) { try { yt.setPlaybackRate(rate); } catch (e) {} }
  }

  document.addEventListener("input", function (e) {
    if (!opened || !e.target.classList || !e.target.classList.contains("pl-range")) return;
    rate = RATES[+e.target.value];
    sync();
  });
  document.addEventListener("click", function (e) {
    if (!opened || !e.target.closest) return;
    if (e.target.closest("[data-pl-flip]")) { flipped = !flipped; sync(); }
  });

  function open(url) {
    var id = videoId(url);
    if (!id) { window.open(url, "_blank", "noopener,noreferrer"); return; }
    close();
    var tr = App.i18n.tr, esc = App.util.esc, I = App.icons;
    flipped = false; // 預設不鏡像（左撇子也一樣），用按鈕切換
    rate = 1;
    el = document.createElement("div");
    el.id = "player";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.innerHTML =
      '<div class="pl-scrim"></div>' +
      '<div class="pl-stage"><div class="pl-box">' +
        '<div class="pl-video' + (flipped ? " flipped" : "") + '"><div id="pl-host"></div></div>' +
      "</div></div>" +
      '<div class="pl-under">' +
        '<div class="pl-ctrl">' +
          '<button class="pl-flip press" data-pl-flip type="button" aria-label="' + esc(tr("pMirror")) + '">' + I.flip + "</button>" +
          '<div class="pl-speed"><span class="pl-rate">1×</span>' + rangeHtml() + "</div>" +
        "</div>" +
        '<div class="pl-rot">' + I.rotate + "<span>" + esc(tr("pRotate")) + "</span></div>" +
      "</div>" +
      '<div class="pl-wrong">' + I.rotate + "<p>" + esc(tr("pFlipSide")) + "</p></div>" +
      '<button class="pl-x press" type="button" aria-label="' + esc(tr("aClose")) + '">' + I.close + "</button>";
    document.body.appendChild(el);
    opened = true;
    root.setAttribute("data-pl", "");
    layout();
    App.shell.render({ quiet: true, noflip: true }); // 底部列左邊的主頁按鈕換成 ×
    sync();

    el.querySelector(".pl-x").addEventListener("click", close);

    try { var lk = window.screen.orientation && window.screen.orientation.lock && window.screen.orientation.lock("landscape-primary"); if (lk && lk.catch) lk.catch(function () {}); } catch (e) {}
    loadApi(function () {
      if (!opened || !document.getElementById("pl-host")) return;
      yt = new window.YT.Player("pl-host", {
        videoId: id,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: function () { sync(); },
          onStateChange: function (e) { if (e.data === 1) sync(); } // 開始播放時再套一次，避免被重設
        }
      });
    });
  }

  function close() {
    if (!opened) return;
    opened = false;
    if (yt && yt.destroy) { try { yt.destroy(); } catch (e) {} }
    yt = null;
    if (el) el.remove();
    el = null;
    curMode = "";
    try { if (window.screen.orientation && window.screen.orientation.unlock) window.screen.orientation.unlock(); } catch (e) {}
    root.removeAttribute("data-pl");
    App.shell.render({ quiet: true, noflip: true });
  }

  // 橫向鎖定提示（手機橫放時蓋住主畫面；播放器開著時不顯示）
  var lock = document.createElement("div");
  lock.className = "rotate-lock";
  document.body.appendChild(lock);
  function paintLock() {
    var tr = App.i18n.tr;
    lock.innerHTML = '<div class="rl-icon">' + App.icons.rotate + "</div><p>" + App.util.esc(tr("pLock")) + "</p>";
  }
  paintLock();

  window.addEventListener("resize", function () { layout(); });
  window.addEventListener("orientationchange", function () { setTimeout(layout, 120); });
  if (window.screen.orientation && window.screen.orientation.addEventListener) window.screen.orientation.addEventListener("change", function () { setTimeout(layout, 60); });
  layout();

  App.player = {
    open: open,
    close: close,
    isOpen: function () { return opened; },
    locked: locked,
    layout: layout,
    sync: sync,
    rangeHtml: rangeHtml,
    repaint: function () { paintLock(); }
  };
})();
