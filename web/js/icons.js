// 圖示庫：簡化的 inline SVG（currentColor）與依網址判斷的平台圖示
(function () {
  function svg(inner) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + inner + "</svg>";
  }
  var S = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';

  var icons = {
    home: svg('<path fill="currentColor" d="M12 2.6 1.8 11.4a1 1 0 0 0 .65 1.76H4.4V20.5a1.4 1.4 0 0 0 1.4 1.4h3.7v-6.2h5V21.9h3.7a1.4 1.4 0 0 0 1.4-1.4v-7.34h1.95a1 1 0 0 0 .65-1.76z"/>'),
    back: svg('<path ' + S + ' stroke-width="2.4" d="M9 6.5 4.5 11 9 15.5"/><path ' + S + ' stroke-width="2.4" d="M4.5 11H15a4.5 4.5 0 0 1 0 9h-3"/>'),
    search: svg('<circle ' + S + ' stroke-width="2.4" cx="10.5" cy="10.5" r="6.5"/><path ' + S + ' stroke-width="2.4" d="m15.5 15.5 5.5 5.5"/>'),
    gear: svg('<path fill="currentColor" fill-rule="evenodd" d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.5-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4L9.6 5a7.6 7.6 0 0 0-2.6 1.5l-2.4-1-2 3.5 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.5 2.4-1a7.6 7.6 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.5zM12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z"/>'),
    close: svg('<path ' + S + ' stroke-width="2.4" d="M6 6l12 12M18 6 6 18"/>'),
    plus: svg('<rect ' + S + ' stroke-width="1.8" x="3" y="3" width="18" height="18" rx="4.5"/><path ' + S + ' stroke-width="1.8" d="M12 7.5v9M7.5 12h9"/>'),
    line: svg('<path fill="currentColor" fill-rule="evenodd" d="M12 3C6.5 3 2 6.600 2 11c0 3.900 3.500 7.200 8.300 7.900.3.1.8.2.9.5.1.3.1.7 0 1l-.1.8c0 .3-.2 1 .9.6s5.900-3.500 8-6c1.500-1.600 2-3.200 2-4.800C22 6.600 17.500 3 12 3zM8.200 13.600H6.300a.4.4 0 0 1-.4-.4V9.100a.4.4 0 0 1 .8 0v3.700h1.500a.4.4 0 0 1 0 .8zm1.900-.4a.4.4 0 0 1-.8 0V9.100a.4.4 0 0 1 .8 0zm4.500 0a.4.4 0 0 1-.7.2l-1.900-2.600v2.400a.4.4 0 0 1-.8 0V9.100a.4.4 0 0 1 .7-.2l1.900 2.600V9.100a.4.4 0 0 1 .8 0zm3.200-2.400a.4.4 0 0 1 0 .8h-1.500v.9h1.500a.4.4 0 0 1 0 .8h-1.900a.4.4 0 0 1-.4-.4V9.100c0-.2.200-.4.400-.4h1.900a.4.4 0 0 1 0 .8h-1.500v.9z"/>'),
    instagram: svg('<rect ' + S + ' stroke-width="2" x="3.5" y="3.5" width="17" height="17" rx="5"/><circle ' + S + ' stroke-width="2" cx="12" cy="12" r="4"/><circle fill="currentColor" cx="17.2" cy="6.8" r="1.2"/>'),
    link: svg('<path ' + S + ' stroke-width="2" d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path ' + S + ' stroke-width="2" d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    person: svg('<circle fill="currentColor" cx="12" cy="8" r="4.2"/><path fill="currentColor" d="M3.8 21.2c0-4.6 3.6-7.4 8.2-7.4s8.2 2.8 8.2 7.4a.8.8 0 0 1-.8.8H4.6a.8.8 0 0 1-.8-.8z"/>'),
    flip: svg('<path ' + S + ' stroke-width="1.8" stroke-dasharray="2.4 2.4" d="M12 3v18"/><path ' + S + ' stroke-width="1.8" d="M9 7 3.5 17H9z"/><path fill="currentColor" d="M15 7l5.5 10H15z"/>'),
    rotate: svg('<rect ' + S + ' stroke-width="1.8" x="7" y="3" width="10" height="18" rx="2.2"/><path ' + S + ' stroke-width="1.8" d="M10.5 18h3"/>'),
    info: svg('<ellipse ' + S + ' stroke-width="2.2" cx="12" cy="6" rx="7.5" ry="3"/><path ' + S + ' stroke-width="2.2" d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6"/><path ' + S + ' stroke-width="2.2" d="M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>'),
    exam: svg('<rect ' + S + ' stroke-width="2.2" x="4.6" y="4" width="14.8" height="17" rx="2.6"/><path ' + S + ' stroke-width="2.2" d="M9 3v3.4h6V3"/><path ' + S + ' stroke-width="2.4" d="m8.4 13.2 2.6 2.6 4.8-5.2"/>'),
    globe: svg('<circle ' + S + ' stroke-width="1.8" cx="12" cy="12" r="9"/><path ' + S + ' stroke-width="1.8" d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9S14.6 18.4 12 21c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z"/>')
  };

  var PLATFORMS = {
    youtube: svg('<path fill="currentColor" fill-rule="evenodd" d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.6 2.6 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8C22 15.2 22 12 22 12s0-3.2-.4-4.8zM10 15V9l5.2 3z"/>'),
    instagram: svg('<rect ' + S + ' stroke-width="2" x="3.5" y="3.5" width="17" height="17" rx="5"/><circle ' + S + ' stroke-width="2" cx="12" cy="12" r="4"/><circle fill="currentColor" cx="17" cy="7" r="1.2"/>'),
    facebook: svg('<path fill="currentColor" d="M13.6 21.5v-8h2.7l.5-3.3h-3.2V8.1c0-.9.4-1.7 1.8-1.7h1.5V3.6S15.6 3.4 14.4 3.4c-2.6 0-4.2 1.6-4.2 4.4v2.4H7.5v3.3h2.7v8z"/>'),
    tiktok: svg('<path fill="currentColor" d="M16.6 2.5h-3.1v12.9a2.7 2.7 0 1 1-2.7-2.7c.3 0 .5 0 .8.1V9.6a5.8 5.8 0 1 0 5 5.8V8.7a6.3 6.3 0 0 0 3.7 1.2V6.8a3.7 3.7 0 0 1-3.7-4.3z"/>'),
    bilibili: svg('<rect ' + S + ' stroke-width="2" x="3" y="6.5" width="18" height="13" rx="3.5"/><path ' + S + ' stroke-width="2" d="m8 3.5 2.5 3M16 3.5l-2.5 3"/><circle fill="currentColor" cx="8.8" cy="12.5" r="1.2"/><circle fill="currentColor" cx="15.2" cy="12.5" r="1.2"/>'),
    x: svg('<path fill="currentColor" d="M17.8 3h3.2l-7 8 8.2 10.8h-6.4l-5-6.5-5.7 6.5H1.9l7.5-8.6L1.6 3h6.6l4.5 5.9zm-1.1 16.8h1.8L7.1 4.8H5.2z"/>'),
    threads: svg('<path ' + S + ' stroke-width="2" d="M17.8 11.2c-.4-3.6-2.4-5.7-5.8-5.7-3.4 0-5.6 2.6-5.6 6.5s2.2 6.5 5.7 6.5c2.8 0 4.7-1.5 4.7-3.6 0-2.2-1.9-3.2-4.4-3.2-1.8 0-2.9.8-2.9 1.9 0 1 .9 1.7 2.2 1.7 2.2 0 3.6-1.5 3.6-4.4v-.5"/>'),
    globe: icons.globe
  };

  function platform(url) {
    var host = "";
    try { host = new URL(String(url || "")).hostname.toLowerCase(); } catch (e) {
      host = String(url || "").toLowerCase().replace(/^[a-z]+:\/\//, "").split(/[\/?#]/)[0];
    }
    host = host.replace(/^www\./, "");
    function is(d) { return host === d || host.slice(-d.length - 1) === "." + d; }
    if (is("youtube.com") || is("youtu.be")) return PLATFORMS.youtube;
    if (is("instagram.com")) return PLATFORMS.instagram;
    if (is("facebook.com") || is("fb.watch")) return PLATFORMS.facebook;
    if (is("tiktok.com")) return PLATFORMS.tiktok;
    if (is("bilibili.com") || is("b23.tv")) return PLATFORMS.bilibili;
    if (is("x.com") || is("twitter.com")) return PLATFORMS.x;
    if (is("threads.net") || is("threads.com")) return PLATFORMS.threads;
    return PLATFORMS.globe;
  }

  icons.platform = platform;
  App.icons = icons;
})();
