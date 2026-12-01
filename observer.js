(function(){'use strict';
const root=document.getElementById('live-observer');if(!root)return;
const status=document.getElementById('observer-status'),summary=document.getElementById('observer-summary'),list=document.getElementById('observer-agents'),filter=document.getElementById('observer-filter'),start=document.getElementById('observer-start'),stop=document.getElementById('observer-stop');
const labels={working:'Đang làm',shell:'Đang chạy lệnh',waiting:'Chờ m xử lý',idle:'Rảnh / chờ việc',done:'Kết thúc phiên con',offline:'Phiên đã đóng'};
const acts={prompt:'Nhận yêu cầu',think:'Đang phân tích',respond:'Trả lời',read:'Đọc',search:'Tìm kiếm',edit:'Sửa code',write:'Ghi file',run:'Chạy lệnh',test:'Kiểm thử',git:'Git',web:'Web',browser:'Trình duyệt',plan:'Lập kế hoạch',delegate:'Giao việc',communicate:'Trao đổi',ask:'Đặt câu hỏi',mcp:'Công cụ',skill:'Skill',wait:'Chờ',error:'Có lỗi',compact:'Thu gọn ngữ cảnh',done:'Kết thúc lượt',other:'Khác'};
const local=['http://127.0.0.1:4748','http://localhost:4748'].includes(location.origin);
let active=false,timer=null,controller=null,epoch=0,snapshot=null;
const el=(tag,t,cls)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;if(cls)e.className=cls;return e};
const time=t=>Number.isFinite(t)?new Date(t).toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'—';
const metrics=[['working','Đang làm'],['shell','Chạy lệnh'],['waiting','Cần phản hồi'],['idle','Rảnh / chờ việc'],['done','Kết thúc phiên con'],['offline','Phiên đã đóng'],['unknown','Nguồn chưa xác minh']];
function render(){
 summary.replaceChildren();list.replaceChildren();
 const a=snapshot?snapshot.agents:[];
 for(const [key,label] of metrics){
  const n=key==='unknown'?a.filter(x=>!x.sourceHealthy).length:a.filter(x=>x.sourceHealthy&&(key===x.status||key==='shell'&&x.shellCount>0)).length;
  const stat=el('div',undefined,'arc-stat');stat.dataset.tone=key;
  stat.append(el('strong',snapshot?String(n):'—','arc-number'),el('span',label,'arc-stat-label'));summary.append(stat);
 }
 if(!snapshot){list.append(el('p','Chưa có dữ liệu trực tiếp. Dấu — nghĩa là chưa biết, không phải 0.','muted'));return}
 summary.append(el('p','Các nhóm trạng thái có thể giao nhau: agent đang làm có thể đồng thời chạy lệnh.','muted'));
 if(!snapshot.sources.length||snapshot.sources.some(s=>!s.ok))summary.append(el('p','Một hoặc nhiều nguồn agent chưa xác minh; không xem trạng thái thiếu dữ liệu là đang chạy.','muted'));
 const rows=a.filter(x=>filter.value==='all'||filter.value==='unknown'&&!x.sourceHealthy||x.sourceHealthy&&(filter.value===x.status||filter.value==='shell'&&x.shellCount>0));
 if(!rows.length)list.append(el('p','Không có phiên phù hợp bộ lọc. Không đồng nghĩa mọi task đã xong.','muted'));
 for(const x of rows){
  const item=el('article',undefined,'arc-agent');item.dataset.tone=x.sourceHealthy?x.status:'unknown';
  const head=el('div',undefined,'arc-agent-head'),sprite=el('div',undefined,'arc-sprite'),identity=el('div');
  sprite.dataset.provider=x.provider;sprite.setAttribute('aria-hidden','true');sprite.append(el('i'));
  identity.append(el('strong',x.project),el('p',(x.provider==='claude'?'CLAUDE CODE':x.provider==='codex'?'CODEX':'UNKNOWN')+' / '+(x.kind==='sub'?'SUB':'MAIN'),'arc-agent-meta'));
  head.append(sprite,identity);item.append(head);
  const b=el('span',x.sourceHealthy?labels[x.status]:'Không xác minh được nguồn','pill arc-state');b.dataset.tone=item.dataset.tone;item.append(b);
  if(x.sourceHealthy&&x.shellCount){const shell=el('span',x.shellCount+' lệnh đang được theo dõi','pill arc-state');shell.dataset.tone='shell';item.append(shell)}
  item.append(el('p','Hoạt động gần nhất: '+(acts[x.activity]||'—')+' · '+time(x.lastEventAt),'muted'));
  if(x.status==='done')item.append(el('p','Phiên kết thúc không phải bằng chứng task đạt nghiệm thu.','muted'));
  list.append(item);
 }
}
function disconnect(message){active=false;epoch++;clearTimeout(timer);if(controller)controller.abort();snapshot=null;status.textContent=message;status.dataset.tone='offline';start.disabled=!local;stop.disabled=true;render()}
async function poll(token){
 if(!active||token!==epoch)return;controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),3500);
 try{
  const r=await fetch('/api/observer/snapshot',{cache:'no-store',signal:controller.signal,credentials:'same-origin'});
  if(!r.ok)throw Error('Unavailable');
  const data=await r.json();if(!Array.isArray(data.agents)||!Array.isArray(data.sources)||!Number.isFinite(data.observedAt)||Math.abs(Date.now()-data.observedAt)>30000)throw Error('Invalid or stale');
  if(token!==epoch||!active)return;snapshot=data;status.dataset.tone=data.sources.length&&data.sources.every(s=>s.ok)?'working':'unknown';status.textContent='Đã nhận snapshot lúc '+time(data.observedAt)+' · làm mới mỗi 5 giây';render();
 }catch{if(token!==epoch||!active)return;snapshot=null;status.dataset.tone='error';status.textContent='Mất kết nối hoặc dữ liệu không hợp lệ/demo. Đang thử lại; không hiển thị trạng thái cũ.';render()}
 finally{clearTimeout(timeout);if(active&&token===epoch)timer=setTimeout(()=>poll(token),5000)}
}
start.onclick=()=>{if(!local||active)return;active=true;start.disabled=true;stop.disabled=false;status.textContent='Đang kết nối Habblaud…';status.dataset.tone='waiting';poll(++epoch)};
stop.onclick=()=>disconnect('Đã ngắt kết nối chủ động.');
filter.onchange=render;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)disconnect('Đã tạm ngắt khi chuyển khỏi trang. Bấm kết nối để đọc lại.')});
start.disabled=!local;stop.disabled=true;status.textContent=local?'Chưa kết nối. Bấm Kết nối để đọc trạng thái thật.':'Bản online chưa kết nối máy chạy agent. Mở bản local trên máy đã chạy companion.';
render();
})();