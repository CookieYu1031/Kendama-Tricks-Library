// 部位與標籤的色票
(function () {
  var GRAY = "#bfbfbf";
  var MAP = {
    "ken-01-tip": "#baf2df",
    "ken-02-Spike": "#d9d0fc",
    "ken-03-joint": "#bfbfbf",
    "ken-04-body": "#eed0fc",
    "cup-01-big_small_cup": "#ffe699",
    "cup-02-base_cup": "#ffe699",
    "stall-01-wing_stilt": "#f8cbad",
    "stall-02-upper_rim_of_cup": "#c5e0b4",
    "stall-03-lower_rim_of_cup": "#bdd7ee",
    "string": "#bfbfbf",
    "tama-01-tama_surface": "#f9adad",
    "tama-02-no_hole": "#bfbfbf",
    "tama-03-hole": "#ffe1e1",
    "tama-04-bevel": "#eed0fc"
  };
  App.colors = {
    WOOD: "#fff2cc",
    GRAY: GRAY,
    of: function (id) {
      return Object.prototype.hasOwnProperty.call(MAP, id) ? MAP[id] : GRAY;
    }
  };
})();
