// 三語字串表與招式／部位／檢定名稱的取名規則
(function () {
  var S = {
    pageHome: ["劍玉圖鑑", "剣玉図鑑", "Kendama Atlas"],
    pageDetail: ["招式詳情", "技の詳細", "Trick Detail"],
    pageInfo: ["其他資料", "その他の情報", "More Info"],
    pageSearch: ["招式搜尋", "技を検索", "Search"],
    linkTitle: ["即將前往", "次のサイトへ移動します", "You're about to visit"],
    linkGo: ["前往", "移動する", "Go"],
    linkClose: ["關閉", "閉じる", "Close"],
    pageAbout: ["關於", "について", "About"],
    aboutName: ["劍玉招式圖鑑\nKendama Tricks Library", "剣玉技図鑑\nKendama Tricks Library", "Kendama Trick Atlas\nKendama Tricks Library"],
    aboutBody: [
      "KTL主要依據球劍接觸部位\n將劍玉招式整理成圖鑑",
      "KTLは、けんとたまが触れる部位で\n剣玉の技を図鑑にまとめています",
      "KTL organises kendama tricks\ninto an atlas by ken-ball contact point"
    ],
    aboutBody2: [
      "致力於提供圖示化查詢\n與學習資源整理",
      "図で探せる検索と\n学習リソースの整理を目指しています",
      "Visual lookup and\nlearning resources in one place"
    ],
    pageSettings: ["設定", "設定", "Settings"],
    pageExam: ["檢定段位", "検定・段位", "Exams & Ranks"],
    empty: ["尚未收錄", "未収録", "Nothing yet"],
    searchHint: ["輸入招式名稱、#標籤 查詢", "技名・#タグで検索", "Type a trick name or #tag"],
    noResult: ["找不到符合的招式", "該当する技がありません", "No matching tricks"],
    lefty: ["左撇子", "左利き", "Left-handed"],
    righty: ["右撇子", "右利き", "Right-handed"],
    installTitle: ["加入主畫面", "ホーム画面に追加", "Add to Home Screen"],
    installBody: [
      "網頁app使用更流暢！\n點擊「分享」，找到「加入主畫面」",
      "ウェブアプリがより快適に！\n「共有」→「ホーム画面に追加」をタップ",
      "Smoother as a web app!\nTap \u201CShare\u201D, then \u201CAdd to Home Screen\u201D."
    ],
    collabTitle: ["KENDAMA101", "KENDAMA101", "KENDAMA101"],
    collabBody: [
      "臺灣劍玉第一品牌！",
      "台湾No.1の剣玉ブランド！",
      "Taiwan's No.1 kendama brand!"
    ],
    author: ["網站製作者", "サイト制作者", "Site by"],
    barInfo: ["其他資料", "その他の情報", "More info"],
    barExam: ["檢定", "検定", "Exams"],
    aHome: ["主頁", "ホーム", "Home"],
    aBack: ["返回", "戻る", "Back"],
    aSearch: ["搜尋", "検索", "Search"],
    aSettings: ["設定", "設定", "Settings"],
    aAbout: ["關於", "このサイトについて", "About"],
    aClose: ["關閉", "閉じる", "Close"],
    pMirror: ["左右鏡像", "左右反転", "Mirror"],
    pSpeed: ["播放速度", "再生速度", "Speed"],
    pRotate: ["建議旋轉螢幕", "画面を横向きに", "Rotate your screen"],
    hintHome: ["點擊標籤／部位查看招式", "タグ・部位をタップして技を見る", "Tap a tag or body part to see tricks"],
    extTitle: ["延伸招式", "派生技", "Variations"],
    secKen: ["持劍", "けん持ち", "Ken grip"],
    secTama: ["持球", "玉持ち", "Tama grip"],
    secString: ["持線", "糸持ち", "String"],
    lblLang: ["語言", "言語", "Language"],
    lblHand: ["慣用手", "利き手", "Handedness"],
    lblText: ["描述文字", "説明文", "Descriptions"],
    textFull: ["預設", "標準", "Default"],
    textLess: ["減少文字", "文字を減らす", "Less text"],
    lblBrand: ["品牌合作", "ブランド提携", "Brand partner"],
    pLock: ["請將裝置轉為直向", "縦向きでご利用ください", "Please rotate to portrait"]
  };
  var IDX = { zh: 0, ja: 1, en: 2 };
  var ORDER = { zh: ["tw", "en"], ja: ["jp", "en", "tw"], en: ["en", "tw", "jp"] };

  function lang() { return App.prefs.data.lang; }
  function first(o, keys) {
    if (!o) return "";
    for (var i = 0; i < keys.length; i++) {
      var v = o[keys[i]];
      if (typeof v === "string" && v.trim() !== "") return v;
    }
    return "";
  }

  App.i18n = {
    tr: function (key) {
      var a = S[key];
      return a ? a[IDX[lang()]] : key;
    },
    // 影片標籤：資料檔寫「教學（解說同義）／示範」（或日英寫法、英文代號）就會依目前語言顯示；其他文字原樣顯示
    videoLabel: function (title) {
      var P = [
        { k: ["教學", "解說", "解説", "講座", "tutorial", "lesson", "guide", "explain", "explanation", "howto", "how-to"], t: ["教學", "講座", "Lesson"] },
        { k: ["示範", "実演", "demo", "demonstration"], t: ["示範", "実演", "Demo"] }
      ];
      var s = String(title || "").trim().toLowerCase();
      for (var i = 0; i < P.length; i++) if (P[i].k.indexOf(s) >= 0) return P[i].t[IDX[lang()]];
      return String(title || "");
    },
    trickName: function (t) { return first(t, ORDER[lang()]); },
    areaName: function (a) { return first(a, ORDER[lang()]); },
    examName: function (x) {
      var l = lang();
      if (!x) return "";
      if (l === "ja") return x.jp || x.tw || "";
      if (l === "en") return x.en || x.tw || "";
      return x.tw || "";
    }
  };
})();
