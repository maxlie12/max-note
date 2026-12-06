'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {sanitize,createServer}=require('./observer-server.cjs');
const fixture=()=>({serverTime:Date.now(),meta:{demo:false,sources:[{provider:'claude',ok:true,path:'/private'},{provider:'codex',ok:false}]},rooms:[{id:'/private',name:'Example project',path:'/private'}],agents:[{roomId:'/private',status:'working',kind:'main',title:'SECRET PROMPT',activity:{kind:'edit',detail:'SECRET COMMAND'},shells:[{command:'SECRET'}],lastEventAt:123,statusSince:120},{roomId:'/private',provider:'codex',status:'shell',kind:'sub'}]});
test('allowlist preserves state without raw prompts, paths or commands',()=>{
 const result=sanitize(fixture());assert.equal(result.agents[0].status,'working');assert.equal(result.agents[0].shellCount,1);assert.equal(result.agents[0].sourceHealthy,true);assert.equal(result.agents[1].sourceHealthy,false);
 assert.doesNotMatch(JSON.stringify(result),/SECRET|\/private/);
});
test('reject demo and malformed snapshots',()=>{
 const raw=fixture();raw.meta.demo=true;assert.throws(()=>sanitize(raw));delete raw.meta.demo;assert.throws(()=>sanitize(raw));
 const malformed=fixture();malformed.agents[0].status='made-up';assert.throws(()=>sanitize(malformed));assert.throws(()=>sanitize({}));
});
test('local server allows GET only, rejects forged host, hides source errors',async()=>{
 let fail=false;const server=createServer({fetchSnapshot:async()=>{if(fail)throw Error('SECRET');return fixture()}});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(4748,'127.0.0.1',resolve)});
 try {
  const base='http://127.0.0.1:4748';
  const good=await fetch(base+'/api/observer/snapshot');assert.equal(good.status,200);assert.equal(good.headers.get('cache-control'),'no-store');assert.equal(good.headers.get('access-control-allow-origin'),null);assert.equal((await good.json()).agents.length,2);
  assert.equal((await fetch(base+'/api/observer/snapshot',{method:'POST'})).status,405);
  assert.equal((await fetch(base+'/api/observer/snapshot',{headers:{Origin:'https://evil.example'}})).status,403);
  assert.equal((await fetch(base+'/api/permissions')).status,404);
  const http=require('node:http');
  const badHost=await new Promise((resolve,reject)=>{http.get(base+'/api/observer/snapshot',{headers:{Host:'evil.example:4748'}},r=>{r.resume();resolve(r.statusCode)}).on('error',reject)});assert.equal(badHost,403);
  fail=true;const unavailable=await fetch(base+'/api/observer/snapshot');assert.equal(unavailable.status,503);assert.doesNotMatch(await unavailable.text(),/SECRET/);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
});