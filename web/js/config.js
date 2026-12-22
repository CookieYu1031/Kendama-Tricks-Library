// 全站設定與全域命名空間 App
window.App = { views: {} };
(function () {
  App.config = {
    // 參考資料頁：title／sub 為 [中, 日, 英]；en 為英文介面專用網址（沒有就用 url）
    refs: [
      { title: ["JKA 官方網站", "JKA 公式サイト", "JKA Official Site"], url: "https://kendama.or.jp/", en: "https://kendama.or.jp/english/" },
      { title: ["JKA SLC 規定", "JKA SLC 規定", "JKA SLC Rules"], url: "https://kendama.or.jp/kiteitou/slckitei/", en: "https://kendama.or.jp/english/learn/skill-level-challenge/" },
      { title: ["GLOKEN 官方網站", "GLOKEN 公式サイト", "GLOKEN Official Site"], url: "https://kendamakentei.com/", en: "https://kendamakentei.com/en/" },
      { title: "Davidrusca.com", sub: "Trick Notation (v1.2)", url: "https://www.davidrusca.com/static/pdf/KendamaTrickNotation1.2.pdf" }
    ],
    // 臺灣劍玉團練：region＝north|central|south|east|island；name、sub 為 [中, 日, 英] 或單一字串；url 為報名／社群連結
    clubs: [],
    // 關於頁底部的品牌推廣
    brands: [
      { name: "Kendama101", url: "https://kendama101.co/" },
      { name: "南方劍客", url: "https://southkendama.com/" }
    ],    author: { handle: "@Cookie_Yu_1031", url: "https://www.instagram.com/cookie_yu_1031/", avatar: "assets/avatar.jpg" }
  };
})();
