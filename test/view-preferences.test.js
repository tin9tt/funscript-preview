const test = require('node:test');
const assert = require('node:assert/strict');
const {createViewPreferences, KEY} = require('../view-preferences');
function memento(initial) {
  let value = initial;
  const writes = [];
  return {get: key => {assert.equal(key,KEY); return value;}, update: (key,next) => {assert.equal(key,KEY); value=next; writes.push(next); return Promise.resolve();}, writes};
}
test('default shared preferences are unwrapped with configured initial zoom',()=>{
  const storage=memento(); const p=createViewPreferences(storage);
  assert.deepEqual(p.get(),{wrap:false,pps:null}); assert.equal(storage.writes.length,0);
});
test('wrap and zoom persist across independent editor sessions and extension reloads',()=>{
  const storage=memento(); const p=createViewPreferences(storage);
  assert.deepEqual(p.update({wrap:true}),{wrap:true});
  assert.deepEqual(p.update({pps:123.5}),{pps:123.5});
  assert.deepEqual(createViewPreferences(storage).get(),{wrap:true,pps:123.5});
});
test('partial changes preserve the other preference and do not persist scroll',()=>{
  const storage=memento({wrap:true,pps:12}); const p=createViewPreferences(storage);
  assert.equal(p.update({time:5000}),null);
  assert.deepEqual(p.update({wrap:false,time:9000}),{wrap:false});
  assert.deepEqual(p.get(),{wrap:false,pps:12});
  assert.deepEqual(storage.writes,[{wrap:false,pps:12}]);
});
test('reset zoom persists null while preserving wrap, redundant changes do not write',()=>{
  const storage=memento({wrap:true,pps:12}); const p=createViewPreferences(storage);
  assert.deepEqual(p.update({pps:null}),{pps:null}); assert.equal(p.update({pps:null,wrap:true}),null);
  assert.deepEqual(createViewPreferences(storage).get(),{wrap:true,pps:null}); assert.equal(storage.writes.length,1);
});
test('invalid stored or incoming preferences are ignored',()=>{
  const storage=memento({wrap:'true',pps:-2}); const p=createViewPreferences(storage);
  assert.deepEqual(p.get(),{wrap:false,pps:null});
  for(const pps of [undefined,0,-1,Infinity,NaN,'12']) assert.equal(p.update({pps,wrap:1}),null);
  assert.equal(storage.writes.length,0);
});
