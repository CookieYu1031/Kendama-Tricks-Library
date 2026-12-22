// 全站設定與全域命名空間 App
window.App = { views: {} };
(function () {
  App.config = {
    // 參考資料頁：title 為 [中, 日, 英] 或單一字串
    refs: [
      { title: "JKA", url: "https://kendama.or.jp/" },
      { title: "GLOKEN", url: "https://kendamakentei.com/" },
      { title: "Davidrusca", url: "https://www.davidrusca.com/" }
    ],
    // 台灣劍玉社群：每筆一列（1×4），links 的 type＝web｜ig，圖示靠右
    clubs: [
      { name: "Kendama101", links: [{ type: "web", url: "https://kendama101.co/" }, { type: "line", url: "https://line.me/ti/g2/b2RZrkfxTac2FwSvx4z3NAqaNkSeVNmHwOigww" }, { type: "ig", url: "https://www.instagram.com/kendama101.co/" }] },
      { name: "台中劍玉部", links: [{ type: "ig", url: "https://www.instagram.com/centralkendama/" }] },
      { name: "超朋友劍玉糖", links: [{ type: "ig", url: "https://www.instagram.com/superfriendskendy/" }] },
      { name: "南方劍客", links: [{ type: "web", url: "https://southkendama.com/" }, { type: "ig", url: "https://www.instagram.com/southkendama/" }] },
      { name: "臺灣劍玉公開賽TKO", links: [{ type: "web", url: "https://taiwankendamaopen.southkendama.com/" }, { type: "ig", url: "https://www.instagram.com/twkendamaopen/" }] }
    ],
    author: { handle: "@Cookie_Yu_1031", url: "https://www.instagram.com/cookie_yu_1031/", avatar: "assets/avatar.jpg" }
  };
})();
