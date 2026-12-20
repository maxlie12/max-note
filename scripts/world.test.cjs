const {test}=require('node:test');
const assert=require('node:assert/strict');
const W=require('../world-model');
test('station positions are scene-specific and inside original artwork',()=>{
  const targets=Object.values(W.scenes).map(scene=>scene.craft.join(','));
  assert.equal(new Set(targets).size,5);
  for(const scene of Object.values(W.scenes))for(const point of [scene.entry,scene.craft,scene.work,scene.rest,...scene.cat,...scene.dog])
    assert.ok(point.every(v=>v>0&&v<1));
});
test('walking moves over time and reaches a world-space station without overshoot',()=>{
  for(const scene of Object.values(W.scenes)){
    const start=W.point(scene.entry),end=W.point(scene.craft);
    const actor={...start,path:W.route(scene,start,end),dir:1};
    W.move(actor,.1,100);
    assert.notDeepEqual([actor.x,actor.y],[start.x,start.y]);
    assert.ok(actor.path.length);
    for(let i=0;i<100;i++)W.move(actor,.1,100);
    assert.deepEqual([actor.x,actor.y],[end.x,end.y]);
  }
});
test('daily routine follows Vietnam time with separate animal schedules',()=>{
  assert.equal(W.hourAt(new Date('2026-12-20T15:30:00Z')),22);
  assert.equal(W.routine(W.scenes.library,23,1).mode,'sleep');
  assert.equal(W.routine(W.scenes.atlas,13,12).mode,'build');
  assert.equal(W.routine(W.scenes.tea,7,1).mode,'tea');
  assert.equal(W.petRoutine(23,1,'cat'),'sleep');
  assert.notEqual(W.petRoutine(12,1,'cat'),W.petRoutine(12,1,'dog'));
});
