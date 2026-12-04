(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FunscriptLayout = api;
})(globalThis, function () {
  'use strict';
  const LEFT = 40;
  const RIGHT = 14;
  const ROW = 190;
  const MAX_SCROLL = 16000000;

  function zoomBounds(width, duration) {
    const minimum = Math.max(width / 7200, 0.01);
    const horizontalLimit = duration > 0 ? (MAX_SCROLL - LEFT - RIGHT) * 1000 / duration : Infinity;
    const verticalLimit = duration > 0 ? MAX_SCROLL / ROW * width * 1000 / duration : Infinity;
    const maximum = Math.max(minimum, Math.min(width / 0.25, horizontalLimit, verticalLimit));
    return [minimum, maximum];
  }

  return {LEFT, RIGHT, ROW, zoomBounds};
});
