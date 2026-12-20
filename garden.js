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
function paint(data) {
  const done = N.doneTodayTasks(data.tasks);
  const totalDone = data.tasks.filter(t=>t.status==="done").length;
  $("garden-life").dataset.harvest = totalDone;
  $("growth").textContent = totalDone+" việc đã xong · "+Math.min(6,Math.floor(totalDone/3))+"/6 cụm hoa. Mỗi 3 việc đã xong trong danh sách thêm một cụm hoa ngoài vườn.";
  document.getElementById('garden-life').dataset.done = done.length;
  const tasks = N.sortTasks(data.tasks.filter(t => t.status !== 'done').concat(done));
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
for (let i=0; i<18; i++) {
  const p = document.createElement('i');
  p.style.left = Math.random()*120 + '%';
  p.style.animationDelay = -Math.random()*14 + 's';
  $('petals').append(p);
}

function syncActivity() {
  const activity = end && minutes === 25 ? "work" : "garden";
  const scene = $("garden-life");
  if (scene.dataset.activity !== activity) scene.dataset.activity = activity;
}
let minutes = 25, remaining = minutes*60, end = 0, today = N.today();
const clock = new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'});
function tick() {
  $('clock').textContent = clock.format(new Date());
  if (today !== N.today()) { today = N.today(); update(); }
  if (end) {
    remaining = Math.max(0,Math.ceil((end-Date.now())/1000));
    if (!remaining) {
      end = 0;
      $('start').textContent = minutes === 25 ? 'Nghỉ 5 phút' : 'Tập trung lại';
      document.title = 'Hết giờ · Max Note';
    }
  }
  syncActivity();
  $('digits').textContent = [Math.floor(remaining/60),remaining%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function reset(m) {
  minutes = m;
  end = 0;
  remaining = m*60;
  $('focus').setAttribute('aria-pressed',m === 25);
  $('rest').setAttribute('aria-pressed',m === 5);
  $('start').textContent = 'Bắt đầu';
  document.title = 'Vườn tập trung · Max Note';
  tick();
}
$('focus').onclick = () => reset(25);
$('rest').onclick = () => reset(5);
$('reset').onclick = () => reset(minutes);
$('start').onclick = () => {
  tick();
  if (!remaining) reset(minutes === 25 ? 5 : 25);
  end = end ? 0 : Date.now()+remaining*1000;
  $('start').textContent = end ? 'Tạm dừng' : 'Tiếp tục';
  syncActivity();
};
tick();
setInterval(tick, 500);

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
