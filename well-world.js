(() => {
  'use strict';
  const $=id=>document.getElementById(id), root=document.documentElement;
  const canvas=$('well-canvas'), scene=$('well-world');
  if(!canvas || !scene) return;
  const ctx=canvas.getContext('2d',{alpha:false}), W=384,H=240;
  if(!ctx) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const titles={well:['Giếng Nguyện Ước','Nhìn trời qua những viên đá phủ rêu.'],cave:['Hang Thủy Tinh','Dòng thác nhỏ chảy qua những tầng đá phát sáng.'],portal:['Cổng Rừng','Một lối đi tới miền bình yên ở phía bên kia.'],bell:['Chuông Bình Yên','Chậm lại, nhớ một việc quan trọng rồi bước tiếp.']};
  const lights={morning:'Sáng',day:'Ban ngày',evening:'Hoàng hôn',night:'Đêm'};
  const palette={
    morning:{sky:['#587e9a','#e7cd9f'],light:'#fff3c1',stone:[63,87,75],moss:[93,137,70],forest:['#314f49','#6b8e68','#bcd69c']},
    day:{sky:['#3b88b5','#bce8d8'],light:'#fff9d4',stone:[73,99,84],moss:[94,152,78],forest:['#355b48','#83af75','#d4e9b3']},
    evening:{sky:['#503e73','#f3a879'],light:'#ffdaa1',stone:[65,66,64],moss:[103,116,63],forest:['#3c424c','#90766a','#f0c58e']},
    night:{sky:['#101c3a','#30436b'],light:'#e5f4ff',stone:[38,53,61],moss:[54,90,70],forest:['#142b37','#3d6962','#91d5ad']}
  };
  const clamp=(n,min=0,max=255)=>Math.max(min,Math.min(max,n));
  const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const hash=(a,b)=>{let n=Math.imul(a,374761393)+Math.imul(b,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
  const rgb=(base,scale,shift=0)=>'rgb('+base.map(v=>Math.round(clamp(v*scale+shift))).join(',')+')';
  const fill=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))};
  const poly=(g,col,points)=>{g.fillStyle=col;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(Math.round(x),Math.round(y)):g.moveTo(Math.round(x),Math.round(y)));g.closePath();g.fill()};
  const line=(g,col,x,y,x2,y2,width=1)=>{g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.moveTo(Math.round(x)+.5,Math.round(y)+.5);g.lineTo(Math.round(x2)+.5,Math.round(y2)+.5);g.stroke()};
  function disk(g,c,x,y,r,yr=r){for(let dy=-yr;dy<=yr;dy++){const dx=Math.floor(r*Math.sqrt(Math.max(0,1-(dy/yr)**2)));fill(g,c,x-dx,y+dy,dx*2+1,1)}}
  function glow(g,x,y,r,color){const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');fill(g,grad,x-r,y-r,r*2,r*2)}
  function gradient(g,colors,x0=0,y0=0,x1=0,y1=H,x=0,y=0,w=W,h=H){let grad=g.createLinearGradient(x0,y0,x1,y1);grad.addColorStop(0,colors[0]);grad.addColorStop(1,colors[1]);fill(g,grad,x,y,w,h)}
  const stars=Array.from({length:65},(_,i)=>[hash(i,88)*W,hash(i,89)*155,hash(i,90)*6]);
  const motes=Array.from({length:34},(_,i)=>[hash(i,99)*W,hash(i,100)*H,hash(i,101)*6,hash(i,102)]);
  function sky(g,p,phase,t){
    gradient(g,p.sky,0,0,0,180);
    if(phase==='night')for(const [x,y,s] of stars){g.globalAlpha=.4+.5*(.5+.5*Math.sin(t*.72+s));fill(g,'#eef4ff',x,y,s>5?2:1,1)}
    g.globalAlpha=1;
    const x=144+38*Math.sin(t*.035),y=52+9*Math.cos(t*.04);
    glow(g,x,y,49,phase==='night'?'#a2beff40':'#fff2ba70');
    disk(g,p.light,x,y,phase==='night'?14:18);
    if(phase==='night'){disk(g,'#cbdff1',x-5,y+3,3);disk(g,'#c7dbee',x+5,y-6,4);disk(g,'#d5e7f6',x+6,y+6,2)}
    else for(let i=0;i<5;i++){const xx=(i*83+t*2)%470-45,yy=45+i%3*25;disk(g,'#ffffff48',xx,yy,25,4);disk(g,'#ffffff33',xx+15,yy-3,14,5)}
  }
  function fern(g,x,y,size,color,flip=1){for(let i=0;i<6;i++){const ang=-1.5+(i-2.5)*.30*flip,len=size*(.65+.07*i),ex=x+Math.cos(ang)*len,ey=y+Math.sin(ang)*len;line(g,color,x,y,ex,ey,1);for(let j=1;j<7;j++){const q=j/7,px=x+(ex-x)*q,py=y+(ey-y)*q,leaf=(1-q)*len*.22;line(g,color,px,py,px+Math.cos(ang-.8)*leaf,py+Math.sin(ang-.8)*leaf,2);line(g,color,px,py,px+Math.cos(ang+.8)*leaf,py+Math.sin(ang+.8)*leaf,2)}}}
  function mushroom(g,x,y,r,cap,stem){fill(g,stem,x-2,y-r,4,r+2);disk(g,cap,x,y-r,r,Math.max(2,Math.floor(r*.48)));fill(g,'#e4f3db44',x-r+2,y-r+1,r*2-4,1);for(let i=0;i<4;i++)fill(g,'#f3f0d877',x-r*.6+i*r*.38,y-r-2-i%2,1,1)}
  function traveller(g,x,y,bob){const yy=y-Math.round(bob);fill(g,'#0b192d',x-6,yy-1,12,2);fill(g,'#c3e4cc',x-4,yy-11,8,8);fill(g,'#eef9e0',x-3,yy-13,6,4);fill(g,'#eaf6df',x-5,yy-10,10,4);fill(g,'#16322c',x-2,yy-9,1,2);fill(g,'#16322c',x+2,yy-9,1,2);fill(g,'#e1f1d7',x-3,yy-4,2,4);fill(g,'#e1f1d7',x+1,yy-4,2,4)}
  function makeLayer(){const c=document.createElement('canvas');c.width=W;c.height=H;return c}
  const terrain=makeLayer(), tg=terrain.getContext('2d');
  let cached='', view='well',phase='night',frame=0,last=-Infinity;
  function wellWall(g,p){
    // Perspective masonry: polar courses with staggered mortar, irregular edges and clustered moss.
    const im=g.createImageData(W,H),a=im.data, cx=192,cy=103,rx=91,ry=72;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const dx=(x-cx)/rx,dy=(y-cy)/ry,theta=Math.atan2(dy,dx),r=Math.hypot(dx,dy);
      const rim=1+Math.sin(theta*11)*.023+Math.sin(theta*19)*.016;
      if(r<rim)continue;
      const course=Math.floor((r-rim)*5.1),courseR=(r-rim)*5.1-course;
      const brickAngle=(theta+Math.PI)*((course+5)*2.6)+course*.57, sector=Math.floor(brickAngle),edge=brickAngle-sector;
      const crack=courseR<.07||edge<.055||edge>.96;
      const shade=hash(course,sector),grain=hash(x>>1,y>>1),detail=hash(x,y);
      const lit=.7+.48*Math.cos(theta+1.05)+.38/(1+course*.65);
      const vignette=Math.max(.46,1-(r-1)*.28);
      const patches=hash(Math.floor(x/6),Math.floor(y/5))*.46+hash(Math.floor(x/15),Math.floor(y/12))*.54;
      const moss=patches>.57||(patches>.46&&courseR<.25);
      const base=moss?p.moss:p.stone;
      let scale=(.67+shade*.46+grain*.17+detail*.08)*lit*vignette;
      if(crack)scale*=.43;else if(courseR<.18||edge<.13)scale*=1.32;else if(courseR>.85)scale*=.67;
      const i=(y*W+x)*4;for(let j=0;j<3;j++)a[i+j]=clamp(base[j]*scale);a[i+3]=255;
    }
    g.putImageData(im,0,0);
    fern(g,66,187,29,rgb(p.moss,1.38));fern(g,298,211,38,rgb(p.moss,1.25),-1);fern(g,102,42,20,rgb(p.moss,.95));
    const random=rng(2909);
    for(let i=0;i<70;i++){const x=random()*W,y=random()*H;const r=Math.hypot((x-cx)/rx,(y-cy)/ry);if(r>1.05)fill(g,rgb(p.moss,.8+random()*.8),x,y,Math.floor(random()*3)+1,1)}
  }
  function wellFrame(g,p,t){
    sky(g,p,phase,t);
    // A crooked beam and a swinging pail, separate from the wall.
    line(g,'#282823',101,134,278,91,9);line(g,'#786446',101,130,278,87,3);
    const dx=Math.sin(t*.55)*5, bx=229+dx,by=144+Math.cos(t*.4)*2;
    line(g,'#c6a977',211,106,bx,by-12,2);
    poly(g,'#292b2b',[[bx-12,by-12],[bx+11,by-10],[bx+8,by+9],[bx-8,by+10]]);
    for(let i=0;i<5;i++)line(g,i%2?'#8b6745':'#a98455',bx-9+i*4,by-8,bx-7+i*3,by+7,2);
    disk(g,'#806f5b',bx,by-9,12,3);disk(g,'#171c22',bx,by-9,8,2);line(g,'#b9aa87',bx-9,by+3,bx+9,by+4,2);
    g.drawImage(terrain,0,0);
  }
  function forest(g,p,portal){
    gradient(g,[p.forest[0],'#081919']);
    const rand=rng(portal?909:433);
    for(let layer=0;layer<3;layer++)for(let i=0;i<9;i++){
      const x=rand()*W,y=rand()*45,w=7+rand()*19,base=portal?185:159;
      const col=rgb(p.stone,.55+layer*.17);
      poly(g,col,[[x-w/2,0],[x+w/2,0],[x+w/3,base],[x-w*.8,base]]);
      line(g,rgb(p.moss,.45+layer*.2),x-w*.3,0,x-w*.5,base,2);
      for(let j=0;j<4;j++){const yy=y+j*26;line(g,col,x,yy,x+(j%2?1:-1)*(15+rand()*30),yy-16,5)}
    }
    // Layered canopy, small leaves and stones.
    for(let i=0;i<95;i++){
      const x=rand()*W,y=rand()*165;
      if(x>W*.33&&x<W*.69&&y>53)continue;
      const color=rgb(p.moss,.45+rand()*.75),r=5+rand()*18;
      disk(g,color,x,y,r,Math.max(2,Math.floor(r*.32)));
      line(g,rgb(p.moss,.9+rand()*.4),x-r*.7,y,x+r*.5,y-1,1);
    }
    poly(g,rgb(p.stone,.66),[[0,158],[67,143],[143,158],[205,141],[284,155],[384,146],[384,240],[0,240]]);
    for(let i=0;i<600;i++){const x=rand()*W,y=150+rand()*90;fill(g,rgb(p.moss,.38+rand()*.82),x,y,1+rand()*7,1+rand()*3)}
    for(let i=0;i<10;i++){const x=i*40+rand()*16,y=175+rand()*39;if(x>132&&x<260)continue;mushroom(g,x,y,4+Math.floor(rand()*6),['#b27b9e','#aeb8ce','#cd9874'][i%3],rgb(p.moss,.8));fern(g,x+10,y+8,18,rgb(p.moss,1.1))}
  }
  function portalFrame(g,p,t){
    g.drawImage(terrain,0,0);
    const x=191,y=66,w=59,h=98;
    glow(g,x,y+h*.8,85,'#d8ff9a45');
    poly(g,'#9db27455',[[x-24,y+h-1],[x+25,y+h-1],[x+57,219],[x-62,219]]);
    fill(g,'#15272c',x-w/2-9,y-8,w+18,h+14);
    fill(g,'#62796f',x-w/2-5,y-6,9,h+13);fill(g,'#82948b',x+w/2-4,y-6,8,h+13);
    fill(g,'#87988c',x-w/2-8,y-8,w+17,8);fill(g,'#4f705b',x-w/2-8,y-12,w+17,6);
    g.save();g.beginPath();g.rect(x-w/2+4,y,w-8,h);g.clip();
    gradient(g,['#91d3ea','#f9f0bb'],0,y,0,y+58,x-w/2,y,w,h);
    disk(g,'#fff9db',x+14,y+19,9);
    poly(g,'#8bc57a',[[x-34,y+54],[x-14,y+42],[x+8,y+49],[x+31,y+37],[x+34,y+h],[x-34,y+h]]);
    poly(g,'#b2d477',[[x-34,y+65],[x+2,y+52],[x+34,y+68],[x+34,y+h],[x-34,y+h]]);
    for(let i=0;i<28;i++){const px=x-24+hash(i,17)*48,py=y+61+hash(i,18)*36;fill(g,i%3?'#679955':'#f6f4ae',px,py,2,2)}
    g.restore();
    for(let i=0;i<13;i++){const xx=x-35+hash(i,30)*70,yy=y+h+hash(i,31)*23;fill(g,'#d2f29a',xx,yy,2,1)}
    traveller(g,143+Math.sin(t*.3)*8,173,Math.sin(t*2)*1.6+1.5);
  }
  const falls=[[119,80,18,27],[148,106,20,28],[179,134,24,34],[215,168,25,29]];
  function caveBase(g,p){
    gradient(g,['#0a1023','#18303c']);
    const rand=rng(995);
    for(let i=0;i<27;i++){const x=rand()*W,h=12+rand()*62;poly(g,rgb(p.stone,.4+rand()*.45),[[x-12,0],[x+18,0],[x+rand()*7,h]])}
    const terraces=[[83,89,79,30],[114,115,89,37],[145,145,94,36],[177,176,106,37],[205,204,118,43]];
    for(const [x,y,w,h] of terraces){poly(g,'#101f31',[[x-w/2,y],[x+w/2,y-6],[x+w/2+14,y+h],[x-w/2-13,y+h]]);poly(g,'#344c60',[[x-w/2,y],[x+w/2,y-6],[x+w/2+1,y+7],[x-w/2-8,y+12]]);
      for(let i=0;i<70;i++){const xx=x-w*.43+rand()*w*.86,yy=y+rand()*h;fill(g,rgb(p.stone,.45+rand()*.85),xx,yy,2+rand()*7,1+rand()*3)}
    }
    for(const [x,y,r,col] of [[80,80,11,'#bb96ff'],[133,104,8,'#7bdbfa'],[206,123,14,'#bd8de8'],[255,158,11,'#77d4e3'],[101,163,7,'#d39dea'],[285,192,8,'#f1b994']]){glow(g,x,y-r,30,col+'50');mushroom(g,x,y,r,col,'#6888a6')}
    for(let i=0;i<22;i++){const x=rand()*W,y=200+rand()*35;fill(g,'#28536a',x,y,3+rand()*10,1)}
  }
  function caveFrame(g,p,t){
    g.drawImage(terrain,0,0);
    for(const [x,y,w,h] of falls){glow(g,x+w/2,y+h*.8,28,'#6de3ff36');fill(g,'#235f79',x,y,w,h);for(let i=0;i<w;i+=2){const offset=(t*14+i*5)%h;fill(g,i%4?'#8fe6ee':'#51a9ce',x+i,y+offset,1,Math.min(9,h-offset));fill(g,'#b7f4eb66',x+i,y+(offset+12)%h,1,3)}disk(g,'#94edfb',x+w/2,y+h-1,w*.7,3);fill(g,'#ddffff',x+3,y,Math.max(3,w-5),1)}
    for(let i=0;i<12;i++){const x=186+hash(i,2)*90,y=213+hash(i,3)*15;fill(g,'#65cde849',x+Math.sin(t+i)*4,y,6+hash(i,4)*12,1)}
    traveller(g,180,137,Math.sin(t*1.7)+1);
  }
  function bellShape(g,x,y,t){
    let sway=Math.sin(t*.65)*2;
    line(g,'#94b69c',x,y-45,x+sway,y-26,2);x+=sway;
    glow(g,x,y+13,42,'#f3c37140');
    poly(g,'#2c4839',[[x-12,y-23],[x+12,y-23],[x+17,y+12],[x+25,y+21],[x-25,y+21],[x-17,y+12]]);
    poly(g,'#9a8a50',[[x-12,y-21],[x+12,y-21],[x+15,y+9],[x+21,y+16],[x-21,y+16],[x-15,y+9]]);
    poly(g,'#6f8462',[[x-9,y-18],[x+6,y-19],[x+10,y+12],[x-14,y+12]]);
    for(let i=0;i<5;i++)fill(g,'#d0a765',x-12-i*2,y-16+i*8,24+i*4,2);
    line(g,'#e4bd7b',x+3,y-17,x-1,y-2,2);line(g,'#e4bd7b',x-1,y-2,x+8,y+7,2);line(g,'#e4bd7b',x+8,y+7,x+3,y+15,2);
    disk(g,'#3e392c',x,y+21,25,4);fill(g,'#ddbd7b',x-22,y+17,44,2);disk(g,'#d1ab71',x,y+24,4,4);
  }
  function bellFrame(g,p,t){
    g.drawImage(terrain,0,0);
    // Calm pond and reflections.
    gradient(g,['#122d32','#08191e'],0,178,0,H,0,178,W,H-178);
    for(let i=0;i<42;i++){const y=180+hash(i,77)*60,x=hash(i,78)*W;fill(g,i%3?'#436f6866':'#a9d5b24d',x+Math.sin(t*.75+i)*6,y,4+hash(i,79)*25,1)}
    const trunk=rgb(p.stone,.95);
    poly(g,trunk,[[75,175],[87,74],[99,40],[104,43],[96,111],[102,178]]);
    line(g,trunk,95,86,209,64,9);line(g,trunk,104,90,154,43,5);
    for(let i=0;i<38;i++){const x=74+hash(i,112)*143,y=35+hash(i,113)*50;disk(g,rgb(p.moss,.72+hash(i,114)*.85),x,y,6+hash(i,115)*12,3+Math.floor(hash(i,116)*5))}
    bellShape(g,191,116,t);
    disk(g,rgb(p.stone,.85),191,169,54,8);disk(g,rgb(p.moss,1.16),191,165,45,5);
    traveller(g,157,163,Math.sin(t*2)+1);
    for(let i=0;i<10;i++)fill(g,'#d2ae6b40',175+hash(i,8)*33,180+i*3,6+hash(i,9)*12,1);
  }
  function draw(t){
    const p=palette[phase],key=view+phase;
    if(window.MaxNoteWellArt?.draw(ctx,view,phase,t)){cached=key;canvas.dataset.phase=phase;canvas.dataset.scene=view;canvas.dataset.art='ready';return}
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    if(cached!==key){tg.clearRect(0,0,W,H);if(view==='well')wellWall(tg,p);else if(view==='cave')caveBase(tg,p);else forest(tg,p,view==='portal');cached=key}
    if(view==='well')wellFrame(ctx,p,t);else if(view==='cave')caveFrame(ctx,p,t);else if(view==='portal')portalFrame(ctx,p,t);else bellFrame(ctx,p,t);
    for(const [x,y,s,r] of motes){const xx=x+Math.sin(s+t*.38)*8,yy=(y+H-t*(1+r*3)%H)%H;ctx.globalAlpha=.26+.53*(.5+.5*Math.sin(t+s));fill(ctx,view==='cave'?'#a9e9ff':'#e4f4a7',xx,yy,r>.92?2:1,1)}
    ctx.globalAlpha=1;canvas.dataset.phase=phase;canvas.dataset.scene=view;
  }
  const on=()=>root.dataset.theme==='well'&&!document.hidden;
  const visible=()=>on()&&scene.getBoundingClientRect().bottom>0&&scene.getBoundingClientRect().top<innerHeight;
  const animated=()=>!reduced.matches&&root.dataset.deskMotion!=='off'&&root.dataset.deskMotion!=='light';
  function tick(ms){if(!visible()||!animated()){frame=0;return}if(ms-last>=55){draw(ms/1000);last=ms}frame=requestAnimationFrame(tick)}
  function sync(){
    phase=palette[root.dataset.seasonLight]?root.dataset.seasonLight:'night';$('well-light').textContent='· '+lights[phase];
    if(frame&&(!visible()||!animated())){cancelAnimationFrame(frame);frame=0}
    if(!on()){stopSound();return}
    if(cached!==view+phase || visible())draw(0);
    if(visible()&&!frame&&animated())frame=requestAnimationFrame(tick);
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
  document.addEventListener('max-note-well-art-ready',()=>{if(on()){draw(0);sync()}});
  reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{stopSound();if(frame)cancelAnimationFrame(frame);frame=0});
  window.addEventListener('pageshow',sync);window.addEventListener('resize',sync,{passive:true});
  new IntersectionObserver(sync).observe(scene);
  sync();
})();
