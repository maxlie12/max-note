'use strict';
const $ = id => document.getElementById(id);
const N = window.MaxNote, key = 'max-note-mvp-v1';
let day = N.today(), dirty = false, original = '';
function read() {
  const raw = localStorage.getItem(key);
  const data = raw === null ? N.fresh() : N.parseBackup(raw);
  N.rollFocusDay(data);
  return data;
}
const taskKey='max-note-garden-task-v1',picker=$('session-task');
picker.onchange=()=>{
  try{localStorage.setItem(taskKey,picker.value)}
  catch{$('error').textContent='Không thể lưu lựa chọn trên thiết bị.'}
};
function paint(data) {
  const done = N.doneTodayTasks(data.tasks);
  const totalDone = data.tasks.filter(t=>t.status==="done").length;
  $("garden-life").dataset.harvest = totalDone;
  $("growth").textContent = totalDone+" việc đã xong · "+Math.min(6,Math.floor(totalDone/3))+"/6 cụm hoa. Mỗi 3 việc đã xong trong danh sách thêm một cụm hoa ngoài vườn.";
  document.getElementById('garden-life').dataset.done = done.length;
  const tasks = N.sortTasks(data.tasks.filter(t => t.status !== 'done').concat(done));
  const selected=localStorage.getItem(taskKey);
  picker.replaceChildren(new Option('Chọn việc',''),...tasks.filter(t=>t.status!=='done').map(t=>new Option(t.title,t.id)));
  if(selected && tasks.some(t=>t.id===selected && t.status!=='done'))picker.value=selected;
  else if(selected)localStorage.removeItem(taskKey);
  $('count').textContent = done.length + '/' + tasks.length;
  $('list').replaceChildren();
  for (const t of tasks) {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = t.status === 'done';
    box.onchange = () => {
      if (!update(current => {
        const task = current.tasks.find(item => item.id === t.id);
        if (!task || task.updatedAt !== t.updatedAt) throw Error('Việc đã thay đổi. Hãy tải lại trang.');
        N.changeStatus(task, box.checked ? 'done' : 'todo');
      })) box.checked = !box.checked;
      else if (box.checked) document.dispatchEvent(new Event("garden-done"));
    };
    label.append(box, (t.focus ? '★ ' : '') + t.title);
    $('list').append(label);
  }
  if (!dirty) {
    day = N.today();
    original = data.reflections[day] || '';
    $('note').value = original;
  }
}
function update(change) {
  try {
    const data = read();
    if (change) {
      change(data);
      localStorage.setItem(key, JSON.stringify(N.parseBackup(data)));
    }
    $('error').textContent = '';
    paint(data);
    return true;
  } catch (e) {
    $('error').textContent = e instanceof SyntaxError || e instanceof DOMException
      ? 'Không thể đọc hoặc lưu dữ liệu trên thiết bị.' : e.message;
    return false;
  }
}
$('add').onsubmit = e => {
  e.preventDefault();
  if (update(data => data.tasks.push(N.makeTask({title:$('title').value})))) $('title').value = '';
};
$('note').oninput = () => { dirty = true; $('saved').textContent = 'Chưa lưu'; };
$('save').onclick = () => {
  if (update(data => {
    if ((data.reflections[day] || '') !== original) throw Error('Ghi chú đã đổi ở tab khác. Sao chép bản nháp trước khi tải lại.');
    data.reflections[day] = $('note').value;
  })) {
    dirty = false;
    $('saved').textContent = 'Đã lưu ' + day.slice(5).split('-').reverse().join('/');
    update();
  } else $('saved').textContent = $('error').textContent;
};
window.onbeforeunload = e => { if (dirty) { e.preventDefault(); e.returnValue = true; } };
window.onstorage = e => { if (!e.key || e.key === key) update(); };
window.onpageshow = () => update();
const notes = document.querySelector('.notes');
$('write').onclick = () => {
  $('memo').append(notes);
  $('memo').showModal();
};
$('memo').onclose = () => $('error').before(notes);
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.onclick = e => { if (e.target.closest('.close')) dialog.close(); };
}
$('music').onclick = () => $('mix').showModal();
const sessionKey='max-note-garden-session-v1';
const initial=()=>({minutes:25,remaining:1500,end:0,restUntil:0});
let session=initial(),today=N.today(),finishing=false,volatile=false;
function restore(){
  if(volatile)return;
  try {
    const s=JSON.parse(localStorage.getItem(sessionKey));
    if(s===null) session=initial();
    else if([5,25].includes(s.minutes)&&Number.isInteger(s.remaining)&&s.remaining>=0&&s.remaining<=s.minutes*60
      &&Number.isSafeInteger(s.end)&&s.end>=0&&s.end<=Date.now()+s.minutes*60000
      &&Number.isSafeInteger(s.restUntil)&&s.restUntil>=0&&s.restUntil<=Date.now()+300000) session=s;
    else session=initial();
  }catch(e){ if(e instanceof SyntaxError)session=initial(); }
}
function persist(){
  try{localStorage.setItem(sessionKey,JSON.stringify(session))}
  catch{volatile=true;$('error').textContent='Không thể lưu phiên trên thiết bị.'}
}
function finish(){
  const deadline=session.end;
  finishing=true;
  const settle=()=>{
    finishing=false;
    restore();
    if(session.end===deadline){
      session.end=session.remaining=0;
      session.restUntil=session.minutes===25?deadline+300000:0;
      persist();
      if(session.minutes===25) document.dispatchEvent(new Event('focus-complete'));
    }
    tick();
  };
  if(navigator.locks)navigator.locks.request(sessionKey,settle).catch(()=>{finishing=false});
  else settle();
}
const clock = new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'});
function tick(){
  $('clock').textContent=clock.format(new Date());
  if(today!==N.today()){today=N.today();update()}
  const {end,minutes,restUntil}=session,now=Date.now();
  if(end && end<=now){
    if(!finishing)finish();
    return;
  }
  const left=end?Math.ceil((end-now)/1000):session.remaining;
  const restEnd=end&&minutes===5?end:restUntil;
  const scene=$('garden-life');
  const activity=end&&minutes===25?'work':restEnd>now?'rest':'garden';
  scene.dataset.restEnd=restEnd;
  if(scene.dataset.activity!==activity)scene.dataset.activity=activity;
  $('digits').textContent=[Math.floor(left/60),left%60].map(n=>String(n).padStart(2,'0')).join(':');
  $('focus').setAttribute('aria-pressed',minutes===25);
  $('rest').setAttribute('aria-pressed',minutes===5);
  const label=end?'Tạm dừng':!left?(minutes===25?'Nghỉ 5 phút':'Tập trung lại'):session.paused?'Tiếp tục':'Bắt đầu';
  if($('start').textContent!==label)$('start').textContent=label;
  document.title=left?'Vườn tập trung · Max Note':'Hết giờ · Max Note';
}
function reset(minutes){
  session={...initial(),minutes,remaining:minutes*60};
  persist();
  tick();
}
$('focus').onclick=()=>reset(25);
$('rest').onclick=()=>reset(5);
$('reset').onclick=()=>reset(session.minutes);
$('start').onclick=()=>{
  restore();
  const now=Date.now();
  if(session.end){
    if(session.end<=now)return tick();
    session.remaining=Math.ceil((session.end-now)/1000);
    session.end=0;
    session.paused=true;
  }else{
    if(!session.remaining)reset(session.minutes===25?5:25);
    session.end=now+session.remaining*1000;
    session.restUntil=0;
    session.paused=false;
  }
  persist();
  tick();
};
function resume(){restore();tick()}
window.addEventListener('pageshow',resume);
window.addEventListener('storage',e=>{
  if(!e.key||e.key===sessionKey)resume();
  if(e.key===taskKey)update();
});
document.addEventListener('DOMContentLoaded',resume);
setInterval(tick,500);

// Generate the six layers locally, only after a volume gesture.
let audio;
const channels = [
  ['Gió núi','22% 40%',370],['Mưa nhẹ','55% 2%',3400],['Suối chảy','95% 76%',1150],
  ['Chim sớm','0% 0%',0],['Chuông gió','55% 47%',1],['Đàn dịu','22% 100%',2]
];
function layer(index, kind) {
  const gain = audio.createGain();
  gain.gain.value = 0;
  gain.connect(audio.destination);
  if (kind > 2) {
    const buffer = audio.createBuffer(1,audio.sampleRate*5,audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
    const noise = audio.createBufferSource(), filter = audio.createBiquadFilter();
    noise.buffer = buffer;
    noise.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = kind;
    filter.Q.value = 0.7;
    noise.connect(filter).connect(gain);
    noise.start();
  } else {
    let step = 0;
    function play() {
      if (!Number(channels[index].input.value)) return;
      const now = audio.currentTime, osc = audio.createOscillator(), env = audio.createGain();
      const freq = [262,330,392,494,440,392,330,294][step++%8];
      osc.frequency.value = freq * [5,3,1][kind];
      if (!kind) osc.frequency.exponentialRampToValueAtTime(freq*8,now+.14);
      env.gain.setValueAtTime(0,now);
      env.gain.linearRampToValueAtTime([.12,.16,.32][kind],now+.035);
      env.gain.exponentialRampToValueAtTime(.0001,now+[.23,2.8,4][kind]);
      osc.connect(env).connect(gain);
      osc.start();
      osc.stop(now+4.1);
    }
    play();
    setInterval(play,[2350,3700,1450][kind]);
  }
  return gain;
}
channels.forEach((channel,index) => {
  const [name,pos,kind] = channel;
  const label = document.createElement('label'), tile = document.createElement('i');
  tile.style.setProperty('--pos',pos);
  const input = channel.input = document.createElement('input');
  input.type = 'range';
  input.value = 0;
  input.oninput = async () => {
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      await audio.resume();
      channel.gain ||= layer(index,kind);
      channel.gain.gain.setTargetAtTime(input.value/400,audio.currentTime,.04);
      $('soundError').textContent = '';
    } catch {
      input.value = 0;
      $('soundError').textContent = 'Trình duyệt chưa bật được âm thanh.';
    }
  };
  label.append(tile,name,input);
  $('channels').append(label);
});
$('mute').onclick = () => {
  for (const c of channels) {
    c.input.value = 0;
    if (c.gain) c.gain.gain.setTargetAtTime(0,audio.currentTime,.02);
  }
};
window.onpagehide = () => audio?.suspend();

// Opt-in ambience. Manual mixer controls always take priority.
let automatic = false;
function followScene() {
  if (!automatic) return;
  const {place,weather,sun} = document.documentElement.dataset;
  const levels = {
    garden:[24,0,32,28,0,0], library:[8,0,0,0,0,24],
    atlas:[12,0,0,0,18,12], tea:[14,0,28,10,18,0], office:[0,0,0,0,0,18]
  }[place] || [];
  if (weather==='rain') levels[1]=38;
  if (weather==='snow') levels[0]=38;
  if (sun==='night'||weather!=='clear') levels[3]=0;
  channels.forEach((c,i)=>{
    c.input.value=levels[i]||0;
    if(c.gain || levels[i]) c.input.oninput();
  });
}
function stopAuto() {
  automatic=false;
  $('ambient').setAttribute('aria-pressed','false');
}
$('ambient').onclick=()=>{
  if(automatic) return $('mute').click();
  automatic=true;
  $('ambient').setAttribute('aria-pressed','true');
  followScene();
};
$('mute').addEventListener('click',stopAuto);
$('channels').addEventListener('input',stopAuto);
document.addEventListener('valley-change',followScene);
document.addEventListener('valley-action',e=>{
  if(!automatic || !audio || audio.state!=='running') return;
  const osc=audio.createOscillator(), env=audio.createGain(), now=audio.currentTime;
  osc.frequency.value=e.detail==='page'?180:720;
  osc.frequency.exponentialRampToValueAtTime(e.detail==='page'?70:1150,now+.12);
  env.gain.value=.025;
  env.gain.exponentialRampToValueAtTime(.0001,now+.25);
  osc.connect(env).connect(audio.destination);
  osc.start(); osc.stop(now+.26);
});
