
(function(root){'use strict';
function mount({getStore,persist,notify,today}){
 const N=root.MaxNote,$=id=>document.getElementById(id),days=['CN','T2','T3','T4','T5','T6','T7'];
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
 const button=(label,fn,cls)=>{const b=el('button',label,cls);b.type='button';b.onclick=fn;return b};
 const state=()=>getStore().routine;
 function save(fn){try{fn(state());if(persist())notify('Đã lưu Daily Routine.')}catch(e){notify(e.message)}}
 let editing=null;
 function editor(item){editing=item?.id||null;$('routine-title').value=item?.title||'';$('routine-minutes').value=item?.minutes??15;$('routine-enabled').checked=item?.enabled??true;for(const c of $('routine-days').querySelectorAll('input'))c.checked=(item?.days||[0,1,2,3,4,5,6]).includes(Number(c.value));$('routine-submit').textContent=item?'Lưu thay đổi':'Thêm routine';$('routine-settings').open=true;$('routine-title').focus()}
 for(let d of [1,2,3,4,5,6,0]){const l=el('label',undefined,'routine-day');const c=el('input');c.type='checkbox';c.value=d;c.checked=true;l.append(c,document.createTextNode(days[d]));$('routine-days').append(l)}
 $('routine-form').onsubmit=e=>{e.preventDefault();const item={id:editing||('r-'+(root.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(16).slice(2))),title:$('routine-title').value.trim(),minutes:Number($('routine-minutes').value),days:[...$('routine-days').querySelectorAll('input:checked')].map(x=>Number(x.value)),enabled:$('routine-enabled').checked};try{N.upsertRoutine(state(),item);if(persist()){reset();notify('Đã lưu Daily Routine.')}}catch(err){notify(err.message)}};
 function reset(){editing=null;$('routine-form').reset();$('routine-submit').textContent='Thêm routine';for(const c of $('routine-days').querySelectorAll('input'))c.checked=true}
 $('routine-cancel').onclick=reset;
 function render(){const s=state(),date=today(),items=N.routineForDay(s,date),list=$('routine-today'),settings=$('routine-list'),suggestions=$('routine-suggestions');
  list.replaceChildren();settings.replaceChildren();suggestions.replaceChildren();
  const done=items.filter(x=>x.status==='done').length,skipped=items.filter(x=>x.status==='skip').length;
  $('routine-summary').textContent=done+'/'+items.length+' hoàn thành · '+skipped+' bỏ qua · '+items.filter(x=>x.status==='todo').reduce((a,x)=>a+x.minutes,0)+' phút còn lại (ước tính)';
  $('routine-progress').max=Math.max(1,items.length);$('routine-progress').value=done;
  if(!items.length)list.append(el('p','Hôm nay chưa có routine. Mở cài đặt để thêm.','muted'));
  for(const r of items){const line=el('div',undefined,'routine-line'),label=el('label',undefined,'routine-check'),c=el('input');c.type='checkbox';c.checked=r.status==='done';c.setAttribute('aria-label','Hoàn thành '+r.title);c.onchange=()=>save(s=>N.setRoutineStatus(s,r.id,date,c.checked?'done':'todo'));const title=el('span',r.title);if(r.status!=='todo')title.style.textDecoration='line-through';label.append(c,title);line.append(label,el('small',(r.minutes?r.minutes+' phút · ':'')+({done:'Xong',skip:'Đã bỏ qua',todo:'Cần làm'}[r.status]),'muted'),button(r.status==='skip'?'Làm lại':'Bỏ qua',()=>save(s=>N.setRoutineStatus(s,r.id,date,r.status==='skip'?'todo':'skip'))));list.append(line)}
  if(!s.items.length)settings.append(el('p','Chưa có cấu hình.','muted'));
  for(const r of s.items){const line=el('div',undefined,'task');line.append(el('strong',r.title),el('p',(r.enabled?'Đang bật':'Tạm dừng')+' · '+r.days.map(d=>days[d]).join(', ')+' · '+r.minutes+' phút','muted'));const row=el('div',undefined,'row');row.append(button('Sửa',()=>editor(r)),button(r.enabled?'Tạm dừng':'Bật lại',()=>save(s=>N.upsertRoutine(s,{...r,enabled:!r.enabled}))),button('Xóa',()=>{if(confirm('Xóa routine này? Lịch sử đã ghi vẫn giữ.')){save(s=>N.removeRoutine(s,r.id));if(editing===r.id)reset()}},'danger'));line.append(row);settings.append(line)}
  const picks=N.routineSuggestions(s);if(!picks.length)suggestions.append(el('p','Không còn gợi ý mẫu.','muted'));
  for(const r of picks){const line=el('div',undefined,'routine-line');line.append(el('span',r.title+' · '+r.minutes+' phút'),button('Thêm',()=>save(s=>N.upsertRoutine(s,r))),button('Ẩn',()=>save(s=>{if(!s.dismissed.includes(r.id))s.dismissed.push(r.id)})));suggestions.append(line)}
  const dates=Object.keys(s.logs).filter(d=>d<=date).sort().reverse().slice(0,7);const hist=$('routine-history');hist.replaceChildren();if(!dates.length)hist.append(el('p','Chưa có lịch sử.','muted'));for(const d of dates){const line=el('div',undefined,'reviewline');line.append(el('strong',d),el('p',s.logs[d].map(x=>(x.status==='done'?'✓ ':'– ')+x.title).join(' · '),'muted'));hist.append(line)}
 }
 function fromTask(t){editor({title:t.title,minutes:t.minutes||15,days:[0,1,2,3,4,5,6],enabled:true});editing=null;$('routine-submit').textContent='Thêm routine';document.querySelector('[data-tab="today"]').click();$('routine-settings').open=true;$('routine-title').focus()}
 return {render,fromTask,reset};
}
root.MaxNoteRoutineUI={mount};
})(window);
