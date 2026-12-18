// 三語字串表與招式／部位／檢定名稱的取名規則
(function () {
  var S = {
    pageHome: ["劍玉圖鑑", "剣玉図鑑", "Kendama Atlas"],
    pageDetail: ["招式詳情", "技の詳細", "Trick Detail"],
    pageInfo: ["其他資料", "その他の情報", "More Info"],
    pageSearch: ["招式搜尋", "技を検索", "Search"],
    pageAbout: ["關於 KTL", "KTLについて", "About KTL"],
    aboutName: ["Kendama\nTrick\nLibrary\n劍玉招式圖鑑", "Kendama\nTrick\nLibrary\n剣玉技図鑑", "Kendama\nTrick\nLibrary\nA kendama trick atlas"],
    aboutBody: [
      "KTL 是依「劍與球的接觸部位」整理的劍玉招式圖鑑。\n點擊劍玉的部位，就能找到從該處開始的招式，並查看三語名稱、練習影片與檢定內容。",
      "KTLは「けんとたまが触れる部位」で整理した剣玉の技図鑑です。\n剣玉の部位をタップすると、その部位から始まる技を探せ、3言語の名称・練習動画・検定内容も見られます。",
      "KTL is a kendama trick atlas organised by the part where ken and ball first touch.\nTap a part of the kendama to find tricks that start there, with names in three languages, practice videos and exam lists."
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
      "品牌合作！\n臺灣劍玉第一品牌 Kendama101！",
      "ブランド提携！\n台湾No.1の剣玉ブランド Kendama101！",
      "Brand partner!\nTaiwan's No.1 kendama brand, Kendama101!"
    ],
    author: ["網站製作者", "サイト制作者", "Site by"],
    barInfo: ["資", "資", "Info"],
    barExam: ["檢", "検", "Exam"],
    aHome: ["主頁", "ホーム", "Home"],
    aBack: ["返回", "戻る", "Back"],
    aSearch: ["搜尋", "検索", "Search"],
    aSettings: ["設定", "設定", "Settings"],
    aAbout: ["關於", "このサイトについて", "About"],
    aClose: ["關閉", "閉じる", "Close"]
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
