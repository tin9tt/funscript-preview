const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../media/model');
const a={at:1000,pos:20}, b={at:1250,pos:100};
test('parses milliseconds and positions, ignores extra metadata and BOM',()=>{
  assert.deepEqual(M.parse('\ufeff'+JSON.stringify({version:'1.0',actions:[a,b]})),[a,b]);
  assert.deepEqual(M.parse('{"actions":[]}'),[]);
});
test('rejects invalid JSON, missing actions, invalid or duplicate time, out-of-range position',()=>{
  for(const text of ['{','{}','{"actions":[{"at":-1,"pos":0}]}','{"actions":[{"at":1,"pos":101}]}','{"actions":[{"at":1,"pos":0},{"at":1,"pos":1}]}','{"actions":[{"at":2,"pos":0},{"at":1,"pos":1}]}']) assert.throws(()=>M.parse(text));
});
test('speed is absolute delta per second, in both directions',()=>{
  assert.equal(M.speed(a,b),320); assert.equal(M.speed({at:1000,pos:100},{at:1250,pos:20}),320);assert.equal(M.speed(a,{at:1500,pos:20}),0);
});
test('strict lower and upper thresholds, cyan to orange, red is thicker',()=>{
  const red={color:'#ef4444',width:3.3};
  assert.deepEqual(M.style(0,10,400),{color:'#38bdf8',width:1.8});
  assert.deepEqual(M.style(9.999,10,400),red);
  assert.deepEqual(M.style(10,10,400),{color:'#38bdf8',width:1.8});
  assert.deepEqual(M.style(400,10,400),{color:'#f97316',width:1.8});
  assert.deepEqual(M.style(400.001,10,400),red);
  assert.deepEqual(M.style(263.5,10,400),{color:'#eabf48',width:1.8});
  assert.equal(M.style(200,10,400).width,1.8);
  assert.equal(M.classify(0,10,400),'normal');
  assert.equal(M.classify(401,10,400),'over');
  assert.equal(M.classify(10,10,400),'normal');
});
test('threshold settings preserve zero and normalize invalid ranges',()=>{
  assert.deepEqual(M.speedBounds(undefined,undefined),[10,400]);
  assert.deepEqual(M.speedBounds(0,400),[0,400]);
  assert.deepEqual(M.style(0,0,400),{color:'#38bdf8',width:1.8});
  assert.deepEqual(M.speedBounds(500,400),[400,400]);
  assert.deepEqual(M.style(400,400,400),{color:'#38bdf8',width:1.8});
  assert.deepEqual(M.speedBounds(-1,400),[0,400]);
});
test('clipping preserves interpolated positions at wrap boundaries',()=>{
  const l=M.clip(a,b,0,1100),r=M.clip(a,b,1100,2000);
  assert.deepEqual(l,[a,{at:1100,pos:52}]);assert.deepEqual(r,[{at:1100,pos:52},b]);
  assert.equal(M.clip(a,b,0,1000),null);
});
test('binary search selects neighbors for viewport clipping',()=>{
  assert.equal(M.lowerBound([a,b],1000),0);assert.equal(M.lowerBound([a,b],1100),1);assert.equal(M.lowerBound([a,b],1251),2);
});
test('wrap row count has no trailing blank row at an exact boundary',()=>{
  assert.equal(M.rowCount(0,1000),1);assert.equal(M.rowCount(2000,1000),2);assert.equal(M.rowCount(2001,1000),3);
});
test('grid intervals are positive and scale with time span',()=>{
  assert.equal(M.tickStep(1000,500),200);assert.equal(M.tickStep(10000,500),2000);
});

test('stationary segments are cyan, normal width, and excluded from warnings regardless of minimum',()=>{
  const v=M.speed(a,{at:1500,pos:20});
  for(const min of [0,10,400]) {
    assert.equal(M.classify(v,min,400),'normal');
    assert.deepEqual(M.style(v,min,400),{color:'#38bdf8',width:1.8});
  }
  assert.equal(M.classify(Number.EPSILON,10,400),'under');
  assert.deepEqual(M.style(Number.EPSILON,10,400),{color:'#ef4444',width:3.3});
});
