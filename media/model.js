/* Shared pure data and geometry helpers; no VS Code or browser dependencies. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FunscriptModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const palette = [[0,[56,189,248]], [.65,[234,191,72]], [1,[249,115,22]]];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function parse(text) {
    const data = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (!data || !Array.isArray(data.actions)) throw new Error('Expected an actions array.');
    let prev = -1;
    return data.actions.map((p, i) => {
      if (!p || !Number.isFinite(p.at) || p.at < 0 || p.at > Number.MAX_SAFE_INTEGER || !Number.isFinite(p.pos) || p.pos < 0 || p.pos > 100) throw new Error(`Invalid action ${i + 1}: expected at >= 0 (ms), pos 0–100.`);
      if (p.at <= prev) throw new Error(`Action ${i + 1}: timestamps must be strictly increasing.`);
      prev = p.at;
      return {at: p.at, pos: p.pos};
    });
  }
  function speed(a, b) { return Math.abs(b.pos - a.pos) * 1000 / (b.at - a.at); }
  function speedBounds(min, max) {
    max = clamp(Number.isFinite(max) ? max : 400, 1, 1000000);
    min = clamp(Number.isFinite(min) ? min : 10, 0, max);
    return [min, max];
  }
  function classify(v, min, max) { return v > 0 && v < min ? 'under' : v > max ? 'over' : 'normal'; }
  function style(v, min, max) {
    if (v === 0) return {color: '#38bdf8', width: 1.8};
    if (classify(v, min, max) !== 'normal') return {color: '#ef4444', width: 3.3};
    const t = max === min ? 0 : clamp((v - min) / (max - min), 0, 1);
    const i = palette.findIndex(s => s[0] >= t);
    if (i <= 0) return {color: '#38bdf8', width: 1.8};
    const [lo, a] = palette[i - 1], [hi, b] = palette[i];
    const u = (t - lo) / (hi - lo);
    return {color: '#' + a.map((n, j) => Math.round(n + (b[j] - n) * u).toString(16).padStart(2, '0')).join(''), width: 1.8};
  }
  function lowerBound(points, at) {
    let a = 0, b = points.length;
    while (a < b) { const m = Math.floor((a+b)/2); if (points[m].at < at) a=m+1; else b=m; }
    return a;
  }
  function clip(a, b, start, end) {
    const left = Math.max(a.at, start), right = Math.min(b.at, end);
    if (right <= left) return null;
    const pos = t => a.pos + (b.pos - a.pos) * (t - a.at) / (b.at - a.at);
    return [{at: left, pos: pos(left)}, {at: right, pos: pos(right)}];
  }
  function rowCount(duration, span) { return Math.max(1, Math.ceil(duration / span - 1e-10)); }
  function tickStep(span, width) {
    const target = Math.max(1, span / Math.max(1, width / 95));
    const power = 10 ** Math.floor(Math.log10(target));
    return ([1,2,5,10].find(n => n * power >= target) || 10) * power;
  }
  return {parse, speed, speedBounds, classify, style, clamp, lowerBound, clip, rowCount, tickStep};
});
