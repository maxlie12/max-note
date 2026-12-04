(() => {
  'use strict';
  const scene = document.getElementById('forest-scene');
  const canvas = document.getElementById('forest-canvas');
  const toggle = document.getElementById('forest-sound');
  const status = document.getElementById('forest-sound-status');
  if (!scene || !canvas || !toggle || !status) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const enabled = () => document.documentElement.dataset.theme === 'forest' && !document.hidden;
  const visible = () => enabled() && scene.getBoundingClientRect().bottom > 0
    && scene.getBoundingClientRect().top < innerHeight;
  const w = canvas.width, h = canvas.height;
  const ctx = canvas.getContext('2d', {alpha:false});
  const terrain = document.createElement('canvas');
  terrain.width = w; terrain.height = h;
  const g = terrain.getContext('2d');
  function rng(seed) {
    return () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296);
  }
  const random = rng(198761);
  const ink = (c,color,x,y,width,height) => {
    c.fillStyle = color; c.fillRect(Math.round(x),Math.round(y),width,height);
  };
  const colors = [
    ['#17356b','#356eae','#76dbf8','#d5fbff','#365994'],
    ['#281d52','#65408a','#b785ed','#f0d9ff','#60457d'],
    ['#452644','#96605b','#f1a375','#ffe0a9','#855a73']
  ];
  function mushroom(x,y,r,tall,palette,lean) {
    const [edge,cap,rim,light,stem]=palette;
    const aura=g.createRadialGradient(x,y,0,x,y,r*2.8);
    aura.addColorStop(0,rim+'40'); aura.addColorStop(1,rim+'00');
    ink(g,aura,x-r*3,y-r*3,r*6,r*6);
    for(let j=0;j<tall;j++){
      const offset=Math.round(lean*j/tall), thick=1+Math.round(r/15);
      ink(g,edge,x+offset-1,y+j,thick+2,1);
      ink(g,stem,x+offset,y+j,thick,1);
    }
    for(let j=-Math.ceil(r*0.5);j<=2;j++){
      const a=j<0 ? Math.round(r*Math.sqrt(Math.max(0,1-Math.pow(j/(r*.54),2)))) : r-(j===2?3:0);
      if (a<=0) continue;
      ink(g,j===1?rim:j>=2?edge:j===0?cap:edge,x-a,y+j,a*2+1,1);
      if(j<0&&a>3)ink(g,cap,x-a+2,y+j,a*2-4,1);
    }
    for(let j=0;j<r*1.5;j++){
      const dx=Math.round((random()*2-1)*r*.85);
      const dy=-Math.floor(random()*r*.30);
      if (Math.abs(dx)<r*.76 || dy>-r*.18) ink(g,j%4===0?light:rim,x+dx,y+dy,1+(j%9===0),1);
    }
    ink(g,light,x-Math.floor(r*.47),y+1,Math.max(2,Math.floor(r*.94)),1);
  }
  if(ctx&&g){
    const sky=g.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#0e102a'); sky.addColorStop(.60,'#242046'); sky.addColorStop(1,'#101b34');
    ink(g,sky,0,0,w,h);
    const mist=g.createRadialGradient(w*.55,48,1,w*.55,60,125);
    mist.addColorStop(0,'#55539788'); mist.addColorStop(1,'#55539700');
    ink(g,mist,0,0,w,h);
    for(let d=0;d<3;d++){
      const shade=['#202344','#161d38','#101831'][d];
      for(let i=0;i<25;i++){
        const x=random()*w, start=Math.floor(random()*70)-38, width=2+d+Math.floor(random()*8);
        for(let y=start;y<h;y+=2) ink(g,shade,x+Math.round(Math.sin(y*.042+x)*4),y,width,2);
        for(let j=0;j<4;j++){
          const p=start+random()*66, sign=j%2?1:-1;
          for(let h0=0;h0<20;h0++) ink(g,shade,x+sign*h0,p-h0*.53,2,d+1);
        }
      }
    }
    for(let x=0;x<w;x+=2) {
      const y=101+Math.sin(x/22)*6+Math.sin(x/7)*3;
      ink(g,'#111b32',x,y,2,h-y);
      ink(g,x%3===0?'#303863':'#20294b',x,y,2,1);
    }
    for(let i=0;i<72;i++){
      const x=random()*w, y=74+random()*34, rad=2+Math.floor(random()*4);
      mushroom(x,y,rad,8+random()*22,colors[Math.floor(random()*3)],random()*8-4);
    }
    const big = [[15,58,18,70,0,6],[59,80,12,39,2,6],[96,44,20,92,0,-7],[125,68,10,56,1,4],[167,76,11,50,2,-3],[192,40,19,94,0,6],[215,65,8,62,2,-4],[242,53,15,87,0,-7],[269,80,11,48,1,4],[304,64,17,71,2,-6],[345,43,22,97,0,6],[375,68,12,65,1,-7],[415,61,17,74,0,5]];
    for(const [x,y,r,t,p,l] of big) mushroom(x,y,r,t,colors[p],l);
    // A small traveller, for a readable sense of scale.
    ink(g,'#f2eefb',194,32,3,3); ink(g,'#e3ddff',193,35,4,3);
    ink(g,'#7986b7',192,36,2,3); ink(g,'#303764',196,33,1,1);
  }
  const spores = Array.from({length:52},()=>[random()*w,random()*h,2+random()*6,random()*7,random()]);
  let frame=0, last=-100;
  function draw(t) {
    if (!ctx || !g) return;
    ctx.drawImage(terrain,0,0);
    spores.forEach(([x,y,s,p,v])=>{
      const yy=(y+h-(t*s)%h)%h, xx=x+3*Math.sin(t*.55+p);
      const alpha=.18+(1+Math.sin(t*1.45+p))*.24;
      ctx.globalAlpha=alpha;
      if(v>.94)ink(ctx,'#617bad',xx-1,yy-1,3,3);
      ink(ctx,v>.68?'#ffd9ac':v>.30?'#a7cfff':'#c8a7ff',xx,yy,v>.94?2:1,1);
    });
    ctx.globalAlpha=1;
  }
  function tick(ms) {
    if (!visible() || reduced.matches) { frame=0; return; }
    if (ms-last>=40) { draw(ms/1000); last=ms; }
    frame=requestAnimationFrame(tick);
  }
  function syncArt() {
    if(frame && (!visible()||reduced.matches)){cancelAnimationFrame(frame);frame=0;}
    if (!visible()) return;
    draw(0);
    if(!frame&&!reduced.matches)frame=requestAnimationFrame(tick);
  }

  let audio=null, busy=false, generation=0;
  function renderSound(message='') {
    toggle.textContent = audio ? 'Tắt âm nền' : 'Bật âm nền';
    toggle.setAttribute('aria-pressed',String(Boolean(audio)));
    status.textContent=message;
  }
  function stopSound() {
    generation++;
    if(!audio) return;
    const old=audio; audio=null;
    clearInterval(old.timer);
    const now=old.ac.currentTime;
    old.master.gain.cancelScheduledValues(now);
    old.master.gain.setTargetAtTime(0,now,.025);
    setTimeout(()=>old.ac.close().catch(()=>{}),100);
    renderSound('Đã tắt âm nền.');
  }
  // Original quiet bell motif + procedural wind, not an extract from the Reel.
  const motif=[62,69,72,null,65,null,69,76,null,74,69,null,67,72,null,64,69,null,65,null];
  function startAmbient(ac) {
    const master=ac.createGain();
    master.gain.setValueAtTime(0,ac.currentTime);
    master.gain.linearRampToValueAtTime(.42,ac.currentTime+1.2);
    master.connect(ac.destination);
    const noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
    const data=noise.getChannelData(0), seeded=rng(119); let smooth=0;
    for(let i=0;i<data.length;i++){smooth=(smooth*.98)+((seeded()*2-1)*.02);data[i]=smooth;}
    for(let i=0;i<512;i++){const blend=i/512;data[i]*=blend;data[data.length-1-i]*=blend;}
    const wind=ac.createBufferSource(), filter=ac.createBiquadFilter(), air=ac.createGain();
    wind.buffer=noise;wind.loop=true;filter.type='lowpass';filter.frequency.value=490;air.gain.value=.11;
    wind.connect(filter);filter.connect(air);air.connect(master);wind.start();
    let next=ac.currentTime+.15,i=0;
    function schedule(){
      if(ac.state!=='running')return;
      if(next<ac.currentTime)next=ac.currentTime+.04;
      while(next<ac.currentTime+.65){
        const midi=motif[i%motif.length];
        if(midi!=null){
          const hz=440*2**((midi-69)/12);
          for(const [ratio,amp,decay] of [[1,.088,1.64],[2.006,.015,.82]]){
            const tone=ac.createOscillator(), gain=ac.createGain();
            tone.type='sine';tone.frequency.value=hz*ratio;
            gain.gain.setValueAtTime(.0001,next);
            gain.gain.exponentialRampToValueAtTime(amp,next+.08);
            gain.gain.exponentialRampToValueAtTime(.0001,next+decay);
            tone.connect(gain);gain.connect(master);
            tone.start(next);tone.stop(next+decay+.03);
          }
        }
        i++;next+=.84;
      }
    }
    schedule();
    return {ac,master,timer:setInterval(schedule,250)};
  }
  toggle.addEventListener('click',async ()=>{
    if (audio) { stopSound(); return; }
    if (busy || !enabled()) return;
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context){renderSound('Trình duyệt không hỗ trợ âm nền.');return;}
    busy=true;const token=++generation;let ac;
    try{
      ac=new Context();
      await ac.resume();
      if(token!==generation || !enabled()){await ac.close();return;}
      if(ac.state!=='running')throw new Error('Audio unavailable');
      audio=startAmbient(ac);
      ac.addEventListener('statechange',()=>{if(audio?.ac===ac && ac.state!=='running')stopSound();});
      renderSound('Đã bật âm nền Rừng Nấm.');
    }catch{
      if(ac && ac.state!=='closed')ac.close().catch(()=>{});
      renderSound('Chưa phát được âm nền. Hãy thử lại.');
    }finally{busy=false;}
  });
  function sync(){ if(!enabled())stopSound(); syncArt(); }
  new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  if ('IntersectionObserver' in window) new IntersectionObserver(syncArt).observe(scene);
  if (reduced.addEventListener) reduced.addEventListener('change',syncArt);
  else if (reduced.addListener) reduced.addListener(syncArt);
  document.addEventListener('visibilitychange',sync);
  addEventListener('pagehide',stopSound);
  sync();
})();
