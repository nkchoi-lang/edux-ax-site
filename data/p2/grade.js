/* 웹용: 채점은 서버가 합니다. */
var AX2 = window.AX2 = window.AX2 || {};
AX2.levelFromRatio = function (r) { return r < 0.25 ? 1 : r < 0.5 ? 2 : r < 0.8 ? 3 : 4; };
