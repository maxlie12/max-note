// Only record completed interactions. This store never contains a task or a note.
(function(root){
  const key='max-note-friends-v1';
  const traits={
    cat:{name:'Mèo',likes:'pet',description:'Thích được vuốt ve, hay nằm cạnh bạn đọc sách.'},
    dog:{name:'Chó',likes:'play',description:'Mê đuổi bóng, thích theo bạn đi dạo.'}
  };
  const actions={pet:'Vuốt ve',play:'Chơi bóng',feed:'Cho ăn'};
  function fresh(){
    const profile=()=>({bond:0,visits:{},last:{}});
    return {cat:profile(),dog:profile(),history:[],days:[],focus:0};
  }
  function decode(raw){
    if(raw===null)return fresh();
    const m=JSON.parse(raw);
    if(!Array.isArray(m.history)||!Array.isArray(m.days)||!Number.isSafeInteger(m.focus))throw Error();
    for(const id of Object.keys(traits)){
      const p=m[id];
      if(!Number.isSafeInteger(p?.bond)||!p.visits||!p.last)throw Error();
    }
    return m;
  }
  function favorite(p){
    return Object.keys(p.visits).sort((a,b)=>p.visits[b]-p.visits[a])[0];
  }
  function record(m,id,action,place,now,day){
    if(action==='focus')m.focus++;
    else if(action==='grow'){
      if(m.days.includes(day))return false;
      m.days.push(day);
    }else{
      const p=m[id];
      if(now-(p.last[action]||0)<60000)return false;
      p.last[action]=now;
      p.bond+=traits[id].likes===action?2:1;
      p.visits[place]=(p.visits[place]||0)+1;
    }
    m.history.unshift({id,action,place,now});
    m.history.length=Math.min(30,m.history.length);
    return true;
  }
  function decide(p,id,place,hour,t,work,now,base){
    if(hour<6||hour>=22)return 'sleep';
    const near=favorite(p)===place;
    const phase=Math.floor((t+(id==='cat'?0:6))/12)%5;
    const fed=now-(p.last.feed||0)<3*3600000;
    if(work && (p.bond>=2||id==='cat'))return 'near';
    if(base==='feed'&&!fed)return 'feed';
    if(p.bond>0 && (phase===0||phase===1&&near||phase===3&&p.bond>=6))return 'near';
    if(id==='dog'&&!work&&phase===2&&now-(p.last.play||0)>120000)return 'play';
    if(id==='cat'&&fed&&phase===4)return 'sleep';
    return base==='feed'?'walk':base;
  }
  if(typeof module!=='undefined'){module.exports={fresh,decode,record,decide,favorite};return}
  const el=id=>document.getElementById(id);
  const dialog=el('journal'),scenes=root.MaxNoteWorld.scenes;
  let memory=fresh(),blocked=false;
  function load(){
    try{memory=decode(localStorage.getItem(key));blocked=false}
    catch{blocked=true}
  }
  load();
  const clock=new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'});
  function save(id,action){
    load();
    const now=Date.now();
    if(!record(memory,id,action,el('garden-life').dataset.place,now,root.MaxNote.today()))return;
    if(!blocked)try{localStorage.setItem(key,JSON.stringify(memory))}catch{blocked=true}
    if(dialog.open)render();
  }
  function render(){
    el('warning').textContent=blocked?'Chưa lưu được nhật ký trên thiết bị.':'';
    el('stats').textContent=memory.days.length+' ngày hoàn thành việc  ·  '+memory.focus+' phiên tập trung trọn vẹn';
    for(const id of Object.keys(traits)){
      const p=memory[id], place=scenes[favorite(p)]?.name;
      el(id+'-bond').textContent=(p.bond>=6?'Quấn quýt':p.bond>=2?'Thân thiết':'Làm quen')+' · '+p.bond+' ♥';
      el(id+'-spot').textContent=place?'Hay gặp ở '+place:'Chưa có nơi yêu thích';
    }
    const list=el('memories');
    list.replaceChildren();
    if(!memory.history.length)list.textContent='Thử vuốt ve mèo để ghi kỷ niệm đầu tiên.';
    for(const event of memory.history){
      const item=document.createElement('li'),date=document.createElement('time');
      const title=event.action==='grow'?'Thêm một ngày chăm vườn':event.action==='focus'?'Hoàn thành Pomodoro':actions[event.action]+' · '+traits[event.id]?.name;
      date.textContent=clock.format(event.now);
      item.append(title+' · '+(scenes[event.place]?.name||''),date);
      list.append(item);
    }
  }
  function setup(){
    for(const [id,profile] of Object.entries(traits)){
      const card=el(id+'-profile');
      card.querySelector('p').textContent=profile.description;
      for(const [action,label] of Object.entries(actions)){
        const button=document.createElement('button');
        button.textContent=label;
        button.onclick=()=>{
          dialog.close();
          document.dispatchEvent(new CustomEvent('pet-visit',{detail:{id,action}}));
        };
        card.querySelector('footer').append(button);
      }
    }
    el('open-journal').onclick=()=>{
      load();render();
      const still=matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.life==='paused';
      for(const b of dialog.querySelectorAll('footer button'))b.disabled=still;
      el('still').hidden=!still;
      dialog.showModal();
    };
    window.addEventListener('storage',e=>{if(!e.key||e.key===key){load();render()}});
    document.addEventListener('garden-done',()=>save(null,'grow'));
    document.addEventListener('focus-complete',()=>save(null,'focus'));
  }
  setup();
  root.ValleyFriends={traits,save,get data(){return memory},decide};
})(typeof window!=='undefined'?window:globalThis);
