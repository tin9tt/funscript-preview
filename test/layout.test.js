const test = require('node:test');
const assert = require('node:assert/strict');
const {zoomBounds} = require('../media/layout');

test('short timelines allow a quarter second to two hours per screen', () => {
  assert.deepEqual(zoomBounds(720, 1000), [0.1, 2880]);
});

test('long timelines constrain the maximum zoom in both display modes', () => {
  const [, maximum] = zoomBounds(720, 36000000);
  assert.ok(maximum < 2880);
  assert.ok(maximum * 36000000 / 1000 + 54 <= 16000000);
});
