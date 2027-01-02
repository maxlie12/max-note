(() => {
  'use strict';
  const $=id=>document.getElementById(id), root=document.documentElement;
  const canvas=$('well-canvas'), scene=$('well-world');
  if(!canvas || !scene) return;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const titles={well:['Giếng Nguyện Ước','Nhìn trời qua những viên đá phủ rêu.'],cave:['Hang Thủy Tinh','Dòng thác nhỏ chảy qua những tầng đá phát sáng.'],portal:['Cổng Rừng','Một lối đi tới miền bình yên ở phía bên kia.'],bell:['Chuông Bình Yên','Chậm lại, nhớ một việc quan trọng rồi bước tiếp.']};
  const lights={morning:'Sáng',day:'Ban ngày',evening:'Hoàng hôn',night:'Đêm'};
  const poster=$('well-poster'),loading=$('well-loading'),loadingText=$('well-loading-text'),retry=$('well-retry');
  let view='well',phase='night',cached='',frame=0,last=-Infinity;
  function draw(t){
    const key=view+phase,art=window.MaxNoteWellArt;
    // Never render the old low-detail painting while waiting for the detailed art.
    if(poster.dataset.scene!==view){poster.hidden=true;poster.dataset.scene=view;poster.src=art?.assetURL(view)||'workspace/well/'+view+'.webp?rev=20270102-2'}
    if(art?.draw(ctx,view,phase,t)){
      cached=key;canvas.dataset.phase=phase;canvas.dataset.scene=view;canvas.dataset.art='ready';loading.hidden=true;return true
    }
    cached='';canvas.dataset.art=art?.state(view)==='failed'||!art?'failed':'loading';
    loading.hidden=false;loadingText.textContent=canvas.dataset.art==='failed'?'Không tải được chuyển động.':'Đang tải tranh pixel…';
    retry.hidden=canvas.dataset.art!=='failed';
    return false
  }
  poster.addEventListener('load',()=>{if(poster.dataset.scene===view&&poster.currentSrc===poster.src)poster.hidden=false});
  retry.addEventListener('click',()=>{window.MaxNoteWellArt?.retry(view);sync()});
  const on=()=>root.dataset.theme==='well'&&!document.hidden;
  const visible=()=>on()&&scene.getBoundingClientRect().bottom>0&&scene.getBoundingClientRect().top<innerHeight;
  const animated=()=>!reduced.matches&&root.dataset.deskMotion!=='off'&&root.dataset.deskMotion!=='light';
  function tick(ms){if(!visible()||!animated()||canvas.dataset.art!=='ready'){frame=0;return}if(ms-last>=55){draw(ms/1000);last=ms}frame=requestAnimationFrame(tick)}
  function sync(){
    phase=lights[root.dataset.seasonLight]?root.dataset.seasonLight:'night';$('well-light').textContent='· '+lights[phase];
    if(frame&&(!visible()||!animated())){cancelAnimationFrame(frame);frame=0}
    if(!on()){stopSound();return}
    if(cached!==view+phase || visible())draw(0);
    if(visible()&&!frame&&animated()&&canvas.dataset.art==='ready')frame=requestAnimationFrame(tick);
  }
  function updateReminder(){const title=$('desk-next-title')?.textContent?.trim();$('well-next').textContent=title&&!['Chưa có việc ưu tiên','Chưa có việc sẵn sàng'].includes(title)?'Bước tiếp theo: '+title:'Chưa có việc ưu tiên. Chọn một việc cho hôm nay.'}
  $('well-today').addEventListener('click',()=>{document.querySelector('[data-tab="today"]').click();$('desk-next-open').scrollIntoView({block:'center',behavior:animated()?'smooth':'auto'});$('desk-next-open').focus({preventScroll:true})});
  document.querySelectorAll('[data-well-scene]').forEach(b=>b.addEventListener('click',()=>{
    if(!titles[b.dataset.wellScene])return;
    if(view!==b.dataset.wellScene){stopSound();view=b.dataset.wellScene;cached=''}
    document.querySelectorAll('[data-well-scene]').forEach(b2=>b2.setAttribute('aria-pressed',String(b2.dataset.wellScene===view)));
    [$('well-title').textContent,$('well-description').textContent]=titles[view];
    $('well-reminder').hidden=view!=='bell';if(view==='bell')updateReminder();sync();
  }));
  const nextTitle=$('desk-next-title');if(nextTitle)new MutationObserver(updateReminder).observe(nextTitle,{childList:true,characterData:true,subtree:true});
  // Original nonmusical environmental sound: filtered noise, randomized water drops or insect chirps.
  const sound=$('well-sound'), status=$('well-status');let audio=null, generation=0, pending=false;
  function soundUI(message=''){sound.setAttribute('aria-pressed',String(!!audio));sound.textContent=audio?'♪ Tắt âm nền':'♪ Bật âm nền';status.textContent=message}
  function stopSound(){generation++;if(!audio)return;const old=audio;audio=null;clearTimeout(old.timer);old.ac.close().catch(()=>{});soundUI('Đã tắt âm nền.')}
  function ambient(ac){
    const master=ac.createGain(),buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),samples=buffer.getChannelData(0);let low=0;
    for(let i=0;i<samples.length;i++){low=low*.95+(Math.random()*2-1)*.05;samples[i]=low*Math.min(1,i/500,(samples.length-i)/500)}
    master.gain.value=.32;master.connect(ac.destination);
    const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=view==='cave'?1400:430;gain.gain.value=view==='cave'?.24:.12;source.connect(filter);filter.connect(gain);gain.connect(master);source.start();
    const state={ac,master,timer:0};
    function event(){
      if(audio!==state||ac.state!=='running')return;
      const now=ac.currentTime,osc=ac.createOscillator(),g=ac.createGain(),water=view==='well'||view==='cave';
      const bell=view==='bell', f=water?440+Math.random()*700:bell?420:1800+Math.random()*1100, duration=water?.24:bell?1.2:.07;
      osc.frequency.setValueAtTime(f,now);osc.frequency.exponentialRampToValueAtTime(f*(water?.35:bell?.985:.85),now+duration);
      g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(water?.15:bell?.035:.025,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+duration);
      osc.connect(g);g.connect(master);osc.start(now);osc.stop(now+duration+.02);state.timer=setTimeout(event,water?(view==='cave'?280:900)+Math.random()*1700:bell?9000+Math.random()*9000:2200+Math.random()*2200)
    }
    state.timer=setTimeout(event,250);return state;
  }
  sound.addEventListener('click',async()=>{
    if(audio){stopSound();return}if(pending||!on())return;
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC){soundUI('Trình duyệt không hỗ trợ âm nền.');return}
    const token=++generation;pending=true;let ac;
    try{ac=new AC();await ac.resume();if(token!==generation||!on()){await ac.close();return}if(ac.state!=='running')throw new Error('Audio unavailable');audio=ambient(ac);soundUI('Đã bật âm nền tự nhiên.');ac.addEventListener('statechange',()=>{if(audio?.ac===ac&&ac.state!=='running')stopSound()})}
    catch{if(ac&&ac.state!=='closed')await ac.close().catch(()=>{});soundUI('Không bật được âm nền. Hãy thử lại.')}
    finally{pending=false}
  });
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-theme','data-season-light','data-desk-motion']});
  document.addEventListener('max-note-well-art-change',()=>{if(on())sync()});
  reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{stopSound();if(frame)cancelAnimationFrame(frame);frame=0});
  window.addEventListener('pageshow',sync);window.addEventListener('resize',sync,{passive:true});
  new IntersectionObserver(sync).observe(scene);
  sync();
})();
