const test=require('node:test');const assert=require('node:assert/strict');
require('../studio-motion.js');const M=globalThis.MaxNoteMotion;
test('grounded independent routines stay on the clear floor, pause and cycle',()=>{
 const floor=Array.from({length:280},(_,i)=>M.actorAt(i/10));
 assert.ok(floor.every(a=>a.x>=.48&&a.x<=.72));
 assert.ok(floor.some(a=>a.walk)&&floor.some(a=>!a.walk));
 assert.equal(new Set(floor.filter(a=>a.walk).map(a=>a.frame)).size,4);
 const cat=Array.from({length:250},(_,i)=>M.catAt(i/10));
 assert.ok(cat.every(a=>a.x>=.76&&a.x<=.90));
 assert.equal(new Set(cat.filter(a=>a.walk).map(a=>a.frame)).size,4);
 assert.ok(cat.some(a=>a.frame===4));
 assert.equal(M.catAt(20,true).frame,5);assert.deepEqual(M.catAt(0,true),M.catAt(20,true));
 assert.deepEqual(M.actorAt(0),M.actorAt(27));assert.deepEqual(M.catAt(0),M.catAt(24));
});
