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
const Friends=require('../friends');
test('care has different rewards, one-minute cooldown and bounded history',()=>{
  const m=Friends.fresh();
  let now=Date.now();
  for(const id of ['cat','dog'])Friends.record(m,id,'play','garden',now,'day');
  assert.equal(m.dog.bond,2);
  assert.equal(m.cat.bond,1);
  assert.equal(Friends.record(m,'cat','play','garden',now+2000,'day'),false);
  for(let i=0;i<40;i++)Friends.record(m,'cat','pet','library',now+=61000,'day');
  assert.equal(m.history.length,30);
  assert.equal(Friends.favorite(m.cat),'library');
  assert.deepEqual(Friends.decode(JSON.stringify(m)),m);
  assert.throws(()=>Friends.decode('{}'));
  assert.equal(Friends.decide(m.cat,'cat','library',13,15,false,now,'walk'),'near');
  assert.equal(Friends.decide(m.cat,'cat','library',23,15,false,now,'walk'),'sleep');
  assert.equal(Friends.decide(m.dog,'dog','garden',13,19,false,now,'walk'),'play');
  Friends.record(m,null,'grow','garden',now,'day');
  Friends.record(m,null,'grow','garden',now,'day');
  assert.equal(m.days.length,1);
});
test('breaks use scene stations and include both companions',()=>{
  for(const scene of Object.values(W.scenes)){
    for(const [second,mode,friend] of [[0,'tea'],[15,'stroke','cat'],[40,'fetch','dog'],[70,'idle']]){
      const p=W.breakPlan(second);
      assert.equal(p.mode,mode);
      assert.equal(p.friend,friend);
      assert.ok(scene[p.goal]);
    }
  }
});
test('fatigue recovers and rain only changes outdoor daytime plans',()=>{
  const events=[{action:'focus',now:0},{action:'focus',now:1800000}];
  const tired=W.energy(events,1800000);
  assert.ok(tired<=45);
  assert.equal(W.energy(events,7200000),100);
  assert.equal(W.freePlan(W.scenes.library,13,0,'rain',tired,'cat').mode,'nap');
  assert.equal(W.freePlan(W.scenes.garden,23,0,'rain',100,'dog').mode,'sleep');
  assert.equal(W.freePlan(W.scenes.garden,13,0,'rain',100,'dog').mode,'shelter');
  const m=Friends.fresh();
  m.cat.bond=m.dog.bond=2;
  assert.equal(W.invite(m,{cat:42,dog:102},'cat'),'dog');
  assert.equal(W.invite(m,{cat:240,dog:202}),undefined);
  assert.equal(W.freePlan(W.scenes.office,13,0,'clear',100,'cat').mode,'stroke');
});
