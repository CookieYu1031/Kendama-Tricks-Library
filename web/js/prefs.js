// 使用者偏好（語言、鏡像）：讀寫 localStorage 並套用到 <html>
(function () {
  var KEY = "ktap-settings";
  var LANGS = { zh: "zh-Hant", ja: "ja", en: "en" };
  var data = { lang: "zh", mirror: false, text: "full" };
  try {
    var raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && typeof raw === "object") {
      if (LANGS[raw.lang]) data.lang = raw.lang;
      if (typeof raw.mirror === "boolean") data.mirror = raw.mirror;
      if (raw.text === "full" || raw.text === "less" || raw.text === "none") data.text = raw.text;
    }
  } catch (e) {}

  App.prefs = {
    data: data,
    set: function (key, value) {
      if (key === "lang" && LANGS[value]) data.lang = value;
      else if (key === "mirror") data.mirror = !!value;
      else if (key === "text" && (value === "full" || value === "less" || value === "none")) data.text = value;
      else return;
      try { localStorage.setItem(KEY, JSON.stringify({ lang: data.lang, mirror: data.mirror, text: data.text })); } catch (e) {}
      this.apply();
    },
    apply: function () {
      var root = document.documentElement;
      root.setAttribute("lang", LANGS[data.lang]);
      root.setAttribute("data-mirror", data.mirror ? "on" : "off");
      root.setAttribute("data-text", data.text);
    }
  };
})();
