'use strict';
// Local-only, read-only Max Note companion. Never expose this port to the Internet.
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),HOST='127.0.0.1',PORT=4748;
const UPSTREAM='http://127.0.0.1:4747/api/snapshot';
const states=new Set(['working','waiting','idle','shell','done','offline']);
const activities=new Set(['prompt','think','respond','read','search','edit','write','run','test','git','web','browser','plan','delegate','communicate','ask','mcp','skill','wait','error','compact','done','other']);
const provider=x=>x==='codex'?'codex':x===undefined||x==='claude'?'claude':'unknown';
const short=(v,max=100)=>typeof v==='string'?v.slice(0,max):'';
const stamp=v=>Number.isFinite(v)&&v>=0?v:null;
function sanitize(raw){
 if(!raw||raw.meta?.demo!==false||!Array.isArray(raw.agents)||!Array.isArray(raw.rooms)||!Array.isArray(raw.meta.sources)||!Number.isFinite(raw.serverTime))throw Error('Snapshot invalid or demo');
 if(raw.agents.length>1000||raw.rooms.length>1000||raw.meta.sources.length>1000)throw Error('Snapshot too large');
 const rooms=new Map(raw.rooms.filter(r=>r&&typeof r.id==='string').map(r=>[r.id,short(r.name)||'Unknown project']));
 const sources=raw.meta.sources.map(s=>({provider:provider(s?.provider),ok:s?.ok===true}));
 const agents=raw.agents.map(a=>{
  if(!a||!states.has(a.status)||typeof a.roomId!=='string')throw Error('Unknown agent status');
  const p=provider(a.provider);
  const source=sources.filter(s=>s.provider===p);
  return {project:rooms.get(a.roomId)||'Unknown project',provider:p,kind:a.kind==='sub'?'sub':'main',status:a.status,sourceHealthy:source.length>0&&source.every(s=>s.ok),activity:activities.has(a.activity?.kind)?a.activity.kind:null,shellCount:Array.isArray(a.shells)?Math.min(a.shells.length,1000):0,lastEventAt:stamp(a.lastEventAt),statusSince:stamp(a.statusSince)};
 });
 return {observedAt:raw.serverTime,sources,agents};
}
const assets=new Map([['/','office.html'],['/office.html','office.html'],['/index.html','office.html'],['/forest-theme.js','forest-theme.js'],['/forest-theme.css','forest-theme.css'],['/workspace-links.css','workspace-links.css'],['/logic.js','logic.js'],['/appearance.js','appearance.js'],['/observer.js','observer.js'],['/icon.svg','icon.svg'],['/manifest.webmanifest','manifest.webmanifest']]);
const mime={'.css':'text/css','.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
function createServer({fetchSnapshot=async()=>{const r=await fetch(UPSTREAM,{redirect:'error',signal:AbortSignal.timeout(2500)});if(!r.ok)throw Error('Unavailable');const reader=r.body.getReader();let size=0;const chunks=[];try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4*1024*1024)throw Error('Too large');chunks.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{})}return JSON.parse(Buffer.concat(chunks).toString('utf8'))}}={}){
 return http.createServer(async(req,res)=>{
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"};
  const send=(code,type,body)=>{res.writeHead(code,{...headers,'Content-Type':type});res.end(body)};
  if(![HOST+':'+PORT,'localhost:'+PORT].includes(req.headers.host)||req.headers['sec-fetch-site']==='cross-site'&&req.url==='/api/observer/snapshot'||req.headers.origin&& !['http://'+HOST+':'+PORT,'http://localhost:'+PORT].includes(req.headers.origin))return send(403,'text/plain','Forbidden');
  if(req.method!=='GET')return send(405,'text/plain','Read only');
  if(req.url==='/api/observer/snapshot'){try{return send(200,'application/json',JSON.stringify(sanitize(await fetchSnapshot())))}catch{return send(503,'application/json',JSON.stringify({error:'Habblaud unavailable, invalid or in demo mode'}))}}
  const file=assets.get(req.url);if(!file)return send(404,'text/plain','Not found');
  try{return send(200,mime[path.extname(file)]||'application/octet-stream',await fs.readFile(path.join(ROOT,file)))}catch{return send(404,'text/plain','Not found')}
 });
}
if(require.main===module){createServer().listen(PORT,HOST,()=>console.log('Max Note local: http://'+HOST+':'+PORT+' (Habblaud: 127.0.0.1:4747)'))}
module.exports={sanitize,createServer};
