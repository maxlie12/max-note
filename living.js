// One low-resolution stage, drawn only while visible.
(() => {
  const root = document.documentElement;
  const room = document.querySelector('.scene-art');
  const stage = room || document.querySelector('#garden-life');
  if (!stage) return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  stage.append(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pause = document.querySelector('#life-toggle');
  let visible = false, timer, t = 0, reward = 0, manual = 0;
  let visit='', petTime=0, recipient=null;
  const friends=window.ValleyFriends, credited=new Set();
  const ink = '#39243a';
  const colors = {x:ink,w:'#fff5dd',a:'#da8245',b:'#884331',p:'#f59685',
    f:'#ffd399',y:'#ffc44d',g:'#47866b',l:'#99d47b',s:'#507599',u:'#94e6ee',r:'#e75345'};
  const cat = [
    '..x...x.......','..xx.xx.......','..xwwwx.....xx','.xwwaaax...xax',
    '.xwxwwxx...xax','.xwwpwwxxxxax.','..xwwwwwawwx..','..xwwwwaaaax..',
    '...xwwwwwwx...','...xxxxxxxx...'
  ];
  const dog = [
    '...xxxxx........','..xawaaaxx......','.xbaawaabx....xx','.xbxwwxabbx..xwx',
    'xwwwwwaabbxxxax.','xxwwwwwaaaaaxb..','.xxprwwaaaaaax..','...xwwwaaaaabx..',
    '...xwwwaaaabx...','....xxxxxxxx....'
  ];
  const farmer = [
    '......xxxxxx......','.....xyyyyyyx.....','....xyywwyyyyx....','...xyyyyyyyyyyx...',
    '..xxrrrrrrrrrrxx..','.xyyyyyyyyyyyyyyx.','xxxxxxxxxxxxxxxxxx','...xbbbbffffbx....',
    '...xbbfffffffx....','...xbfffxffxfx....','....xbfpffffpx....','.....xfffbbfx.....',
    '....xgrrrrrrgx....','...xgggrrgggggx...','...xlgssgssglgx...','...xffsyssysffx...',
    '....xxssssssxx....','.....xssssssx.....','.....xxxxxxxx.....'
  ];
  if(friends)for(const [id,sprite] of [['cat',cat],['dog',dog]]){
    const portrait=document.querySelector('#'+id+'-profile canvas').getContext('2d');
    sprite.forEach((row,j)=>[...row].forEach((c,i)=>{
      if(colors[c]){portrait.fillStyle=colors[c];portrait.fillRect(4+i,4+j,1,1)}
    }));
    portrait.fillStyle=ink;
    portrait.fillRect(8,14,3,2);
    portrait.fillRect(13,14,3,2);
  }
  function rect(x,y,w,h,c) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function stamp(rows,x,y,blink=false) {
    rows.forEach((line,j)=>{
      for (let i=0;i<line.length;i++) {
        const c = colors[line[i]];
        if (c) rect(x+i,y+j,1,1,c);
      }
    });
    if (blink) rect(x+8,y+9,4,1,colors.f);
  }
  function heart(x,y) {
    stamp(['.xx.xx.','xrrxrrx','xrwrrrx','xrrrrrx','.xrrrx.','..xrx..','...x...'],x-3,y-7);
  }
  function feet(x,y,stride) {
    for (let i=0;i<2;i++) {
      const dx=x+i*4+(i?stride:-stride);
      rect(dx,y,3,3,ink);
      rect(dx+1,y,1,2,colors.b);
    }
  }
  function pet(sprite,x,y,dir,walking,state='idle') {
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.scale(dir,1);
    rect(-7,0,15,2,'#371d3855');
    if(state==='sleep'){
      stamp(sprite===dog?['...xxx..xxxxx.','..xawxxxaaaabx','xxaawwwaaabbbx','xwwxxxxxxxxxxx']:['..xx...xxxxx..','.xwwxxxwwwwwx.','xwaawwwaaaawwx','xwxxwwwawwwwwx','.xxxxxxxxxxxx.'],-7,-4);
      stamp(['www','..w','.w.','www'],0,-11-Math.floor(t%2));
      ctx.restore();
      return;
    }
    if(state==='play') ctx.translate(0,-Math.round(4*Math.abs(Math.sin(t*5))));
    if(state==='feed') ctx.translate(0,Math.round(1+Math.sin(t*6)));
    const step = walking ? Math.floor(t*8)%3-1 : 0;
    feet(-4,-2,step);
    stamp(sprite,-7,-11-Math.abs(step));
    if (!walking && Math.floor(t*2)%5===0) rect(5,-10,2,2,colors.w);
    ctx.restore();
  }
  function person(x,y,dir,mode,seated=false) {
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.scale(dir,1);
    rect(-9,0,19,2,'#45233766');
    const step = mode==='walk' ? Math.floor(t*7)%3-1 : 0;
    if(!seated) feet(-4,-3,step);
    else if(seated==='chair'){
      // The hip rests at the seat height, with bent legs reaching the floor.
      rect(-3,-16,12,5,ink);rect(-2,-15,10,3,colors.g);
      rect(5,-13,4,12,ink);rect(6,-12,2,9,colors.s);rect(4,-2,8,3,ink);
      ctx.translate(0,-13);
    }else{
      rect(-8,-2,16,4,ink);rect(-6,-2,12,2,colors.g);ctx.translate(0,2);
    }
    ctx.translate(0,-Math.abs(step)-(mode==='cheer'?3:0));
    const body=farmer.slice(0,mode==='walk'?17:seated?16:farmer.length);
    // Profile and outfit remain distinct from the garden hat in the indoor rooms.
    if(activePlace&&activePlace!=='garden'&&!room){
      const profile=['.....xxxxxx.......','....xbbbbbbx......','...xbbbbbbbbx.....','...xbbbbbffbx.....','...xbbbbfffffx....','...xbbfffxfffx....','...xbfffffffxx....','....xbffffppx.....','.....xfffffxx.....','....xsssssssx.....','...xssuuuusssx....','...xsssssssssx....','...xssggggsssx....','...xffgssgsffx....','....xxgggggxx.....','.....xgggggx......','.....xxxxxxxx.....'];
      stamp(profile.slice(0,seated?15:profile.length),-9,-18,false);
    } else stamp(body,-9,-21,Math.floor(t*6)%24===0);
    const beat=Math.floor(t*4)%2;
    if(mode==='stroke'||mode==='fetch'){
      stamp(['xxsssxx....','.xssssxx...','..xxxxffxxx','......xfffx','.......xxx.'],2,-8+beat*2);
    }else if(mode==='read'){
      stamp(['xx...x...xx','xwwxxwxxwwx','xwwwxwxwwwx','xwwwxwxwwwx','.xxxxyxxxx.'],-5,-9);
      rect(-3+beat*4,-10,3,2,colors.w);
    } else if(mode==='tea'){
      stamp(['xxxxxxx','xbbbwwx','xwwwwxx','.xxxx..'],1,-10-beat*2);
      rect(3+beat,-14-beat,1,2,colors.w);
    } else if(mode==='build'){
      stamp(['.xxxxxx.','xusssuux','.xxbxxx.','...b....','...b....'],4,-14+beat*3);
      stamp(['xxxxxxxx','xsuusssx','xssussux','xxxxxxxx'],4,-4);
      if(beat) rect(12,-6,2,1,colors.y);
    } else if (mode==='water') {
      const tilt = Math.floor(t*4)%2;
      stamp(['.xxx......xx','xuuux....xux','xsusxxxxxsx.','xuuuuussxx..','xssssssxx...','.xxxxxx.....'],5,-11+tilt);
      for(let i=0;i<6;i++) {
        const d=(t*14+i*2)%11;
        rect(16+d*.4+i%3,-10+tilt+d,1,2,colors.u);
      }
    } else if(mode==='typing'){
      rect(-5,-10+beat,4,2,colors.f);rect(-8,-8,6,2,colors.s);
    } else if(mode==='work') {
      stamp(['.....xxxxxxxxx','.....xsssssssx','.....xsssusssx','.....xsssssssx','xxxxxxxxxxxxxx','xbbbbbbbbbbbbx','xxxxxxxxxxxxxx','xax........xax','xax........xax','xax........xax','xxx........xxx'],0,-11);
      rect(2,-8-Math.floor(t*6)%2,3,2,colors.f);
    }
    ctx.restore();
  }
  const world=window.MaxNoteWorld;
  const assets={};
  if(world) for(const [key,src] of Object.entries({garden:'garden.webp',rooms:'workspace/valley.webp'})){
    const img=assets[key]=new Image();
    img.src=src;img.onload=()=>paint();
  }
  let guest,lastGuest,until=0,nextVisit=8;
  let activePlace='',actor,pets,camX,camY,worldTransform,overview=false;
  let lastPaint=0;
  function makeEntity(p) {
    return {...world.point(p),path:[],target:'',dir:1,mode:'idle'};
  }
  function setGoal(entity,scene,name,pos,mode,immediate=false){
    if(entity.target===name)return;
    entity.target=name;entity.mode=mode;
    const end=world.point(pos);
    if(immediate){Object.assign(entity,end);entity.path=[]}
    else entity.path=world.route(scene,entity,end);
  }
  function choosePlace(place,scene){
    guest=null;
    activePlace=place;
    actor=makeEntity(scene.entry);
    pets={cat:makeEntity(scene.cat[0]),dog:makeEntity(scene.dog[0])};
    camX=camY=undefined;
  }
  const poses={nap:'Ngủ một lát',shelter:'Trú mưa',stroke:'Vuốt ve mèo',fetch:'Chơi bóng với chó',walk:'Đi dạo',idle:'Ngắm cảnh',water:'Tưới cây',read:'Đọc sách',build:'Chế tạo',tea:'Uống trà',work:'Làm việc',sleep:'Nghỉ ngơi',cheer:'Ăn mừng'};
  function sceneImage(place){
    const i=Object.keys(world.scenes).indexOf(place),img=assets[i===0?'garden':'rooms'];
    if(!img?.complete||!img.naturalWidth)return;
    ctx.imageSmoothingEnabled=false;
    if(!i)ctx.drawImage(img,0,0,world.W,world.H);
    else {
      const sx=(i-1)%2*836,sy=i>2?471:0;
      ctx.drawImage(img,sx,sy,836,470,0,0,world.W,world.H);
    }
  }
  function glow(x,y,r,color){
    const gr=ctx.createRadialGradient(x,y,0,x,y,r);
    gr.addColorStop(0,color);gr.addColorStop(1,'#ffaa0000');
    ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function atmosphere(place,scene){
    const {sun,weather}=root.dataset;
    const night=sun==='night', rain=weather==='rain';
    const W=world.W,H=world.H;
    ctx.fillStyle={morning:'#ffd58c1c',day:'#0000',evening:'#c84c273a',night:'#12153789'}[sun]||'#0000';
    ctx.fillRect(0,0,W,H);
    if(rain){ctx.fillStyle='#28486b32';ctx.fillRect(0,0,W,H)}
    for(const [u,v] of scene.lights)glow(u*W,v*H,night?86:55,night?'#ffc66b83':'#ffd88930');
    ctx.save();
    ctx.beginPath();
    for(const [x,y,w,h] of scene.windows)ctx.rect(x*W,y*H,w*W,h*H);
    ctx.clip();
    if(weather!=='clear'||night)for(let i=0;i<200;i++){
      const x=((i*.618+t*(rain?.035:.008))%1)*W;
      const y=((i*.313+t*(rain?.65:weather==='snow'?.085:0))%1)*H;
      if(weather==='clear'&&place==='garden'&&y>H*.24)continue;
      rect(x,y,rain?1:2,rain?10:2,rain?'#c7e9ff8e':night?'#ffffcdb0':'#fffdf5d0');
    }
    if(weather==='clear'&&!night)for(let i=0;i<4;i++){
      const x=((t*.035+i*.23)%1)*W,y=H*(.105+i*.022);
      rect(x-6,y-1,5,2,'#53445d');rect(x,y,4,2,'#53445d');rect(x+4,y-2-Math.floor(t*6+i)%4,5,2,'#53445d');
    }
    ctx.restore();
    if(place==='garden'){
      if(weather==='clear'&&!night){
        // A sparrow lands on the fence, pecks, then takes off again.
        const phase=t%38;
        if(phase<21){
          const flight=phase<5?phase-5:Math.max(0,phase-16);
          const peck=!flight&&Math.sin(t*4)>.76;
          ctx.save();ctx.translate(429+flight*65,397-10*flight*flight);
          ctx.scale(2.2,2.2);
          stamp(['....xxxx..','...xbwxxxy','xxxbbaaxx.','.xbbwwx...','..xxxx....','...x.x....'],-5,peck?-4:-6);
          if(flight)rect(-3,-5-Math.round(Math.sin(t*19)*3),4,3,colors.b);
          ctx.restore();
        }
        for(let i=0;i<3;i++){
          const x=568+i*37+21*Math.sin(t*1.2+i*3),y=416+18*Math.cos(t*.9+i)+5*Math.sin(t*4);
          const wing=2+Math.round(1.7*Math.sin(t*12+i));
          rect(x-wing,y,wing,4,i===1?colors.u:colors.y);
          rect(x+1,y,wing,4,colors.w);rect(x,y+1,1,4,ink);
        }
      }
      // Water and leaves are attached to the pond and tree, respectively.
      for(let i=0;i<19;i++){
        const x=W*(.72+(i*.071)% .22),y=H*(.69+(i*.027)% .13);
        const size=3+8*Math.max(0,Math.sin(t*1.7+i));
        rect(x,y,size,1.5,night?'#bbdcff79':'#fff3b490');
      }
      for(let i=0;i<13;i++){
        const x=W*(.66+((i*.071+t*.007)% .24)), y=H*(.18+((i*.11+t*.032)% .41));
        rect(x,y,2,2,'#ffbbc9c0');
      }
      if(night)for(let i=0;i<16;i++){
        const x=W*(.17+(i*.111)% .63)+5*Math.cos(t+i),y=H*(.60+(i*.19)% .24)+6*Math.sin(t+i);
        glow(x,y,9,'#f8ffb478');rect(x,y,2,2,'#edffb1');
      }
    } else if(place==='atlas'){
      // An animated brass wheel over the large wall gear and pulsing crystal.
      ctx.save();ctx.translate(.115*W,.145*H);ctx.rotate(t*.29);
      ctx.strokeStyle='#e2b251';ctx.lineWidth=3.5;
      ctx.beginPath();ctx.arc(0,0,32,0,Math.PI*2);ctx.stroke();
      for(let i=0;i<8;i++){
        ctx.rotate(Math.PI/4);rect(-3,-39,6,10,'#edba58');
      }
      ctx.restore();
      glow(.075*W,.51*H,26+4*Math.sin(t*3),'#51d7ff9c');
      glow(.88*W,.48*H,38+3*Math.sin(t*2),'#2ccbf68c');
    } else if(place==='tea'){
      // The steam rises from the actual teapot on the low table.
      for(let i=0;i<8;i++){
        const phase=(t*.3+i*.13)%1;
        rect(.14*W+4*Math.sin(phase*8+i),.66*H-phase*29,3,3,'rgba(255,247,218,'+(.6*(1-phase))+')');
      }
    } else if(place==='office'){
      glow(.11*W,.52*H,29,'#66baff66');
      if(actor.mode==='work') rect(.108*W,.522*H,11+Math.floor(t*4)%9,2,'#b5e7ffb0');
    } else if(place==='library'){
      // Flecks of dust float in the sunlit reading area.
      for(let i=0;i<15;i++) rect(W*(.42+((i*.051+t*.007)% .25)),H*(.25+((i*.13+t*.022)% .38)),2,2,'#fff4c97a');
    }
  }
  function mat(entity,kind){
    ctx.save();ctx.translate(entity.x,entity.y);
    rect(-28,-13,56,21,kind==='cat'?'#937374':'#aa7350');rect(-24,-10,48,15,'#e5bb8a');ctx.restore();
  }
  const motion=window.MaxNoteMotion, detailed={};
  const ready=name=>Boolean(detailed[name]?.complete&&detailed[name].naturalWidth);
  function art(name,src){if(!detailed[name]){const img=detailed[name]=new Image();img.onload=()=>{paint();paintProfiles()};img.src=src}return detailed[name]}
  function paintProfiles(){
    if(!friends||!motion)return;
    for(const species of ['cat','dog']){
      const canvas=document.querySelector('#'+species+'-profile canvas');
      if(!canvas||!ready(species))continue;
      canvas.width=96;canvas.height=72;const p=canvas.getContext('2d');
      p.clearRect(0,0,96,72);
      if(species==='cat')motion.atlas(p,detailed.cat,4,3,180,112,48,66,59,-1);
      else motion.image(p,detailed.dog,48,66,56,-1)
    }
  }
  if(motion){
    art('cat','workspace/v3/cat-cycle.webp');if(!room){art('dog','workspace/v3/dog.webp');art('poses','workspace/v3/garden-poses.webp');art('walk-explorer','workspace/v3/walk-explorer.webp')}
  }
  function drawActor(entity,mode,place){
    ctx.save();ctx.translate(entity.x,entity.y);
    const s=(place==='garden'?3.05:4.10)*(.88+entity.y/world.H*.15);
    if(motion&&ready('poses')){
      const poseIndex={idle:0,walk:1,water:2,read:3,work:4,typing:4,tea:5,shelter:5,stroke:6,fetch:6,build:7,nap:8,sleep:8,cheer:0}[mode]??0;
      const dir=entity.dir===1?1:-1,moving=mode==='walk'||entity.path?.length>0,hh=s*20;
      motion.shadow(ctx,0,0,hh*.23,hh*.055);
      if(moving&&ready('walk-explorer'))motion.atlas(ctx,detailed['walk-explorer'],Math.floor(t*8)%4,4,160,208,0,0,hh*1.06,dir);
      else motion.atlas(ctx,detailed.poses,poseIndex,3,208,216,0,mode==='cheer'?-Math.abs(Math.sin(t*4))*4:0,hh*1.10,dir);
      if(mode==='water'){for(let i=0;i<6;i++){let p=(t*1.8+i*.16)%1;rect((dir===1?1:-1)*(s*9+p*9),-s*7+p*s*7,1.5,3,'#a2e8ffbb')}}
      if(mode==='build')for(let i=0;i<4;i++){let q=(t*3+i*.25)%1;rect((dir===1?1:-1)*(hh*.22+q*8),-hh*.15-q*8,1,1,'#ffe184')}
      ctx.restore();return;
    }
    ctx.scale(s,s);
    if(mode==='sleep'||mode==='nap'){
      rect(-15,-3,31,5,'#482d3966');rect(-15,-4,31,5,'#b36e4b');rect(-13,-5,27,2,'#ffc896');
      stamp(['.xxx...........','xbbbxxxxxxxx...','xbffxgggggggxx.','xbffxgggggggggx','.xxxxxxxxxxxxxx'], -9,-9);
      stamp(['www','..w','.w.','www'],4,-15-Math.floor(t%2));
    }else{
      person(0,0,entity.dir,mode==='shelter'?'tea':mode==='work'&&place==='office'?'typing':mode,((place==='office'&&mode==='work')||(place==='library'&&mode==='read'))?'chair':mode==='stroke'||(place==='tea'&&mode==='tea')?'floor':false);
      if(mode==='build') for(let i=0;i<4;i++){
        const q=(t*3+i*.25)%1;
        rect(14+q*8,-7-q*8,1,1,'#ffe184');
      }
    }
    ctx.restore();
  }
  function drawAnimal(entity,species,state,ball){
    ctx.save();ctx.translate(entity.x,entity.y);
    if(motion&&ready(species)&&!(species==='dog'&&state==='sleep')){
      const direction=entity.dir===1?1:-1,h=species==='cat'?35:38;
      motion.shadow(ctx,0,0,h*.54,h*.09);
      if(species==='cat')motion.atlas(ctx,detailed.cat,state==='sleep'?5:state==='walk'?Math.floor(t*8)%4:4,3,180,112,0,0,h,direction);
      else motion.image(ctx,detailed.dog,0,state==='walk'?-Math.round(Math.abs(Math.sin(t*6))*2):0,h,direction);
      ctx.scale(2.8,2.8);
    }else{
      ctx.scale(2.8,2.8);
      pet(species==='cat'?cat:dog,0,0,entity.dir,state==='walk',state==='walk'?'idle':state);
    }
    if(state==='pet'||(state==='near'&&Math.floor(t)%7===0)){
      heart(0,-13-Math.floor(t*2)%2);
    }
    if(state==='near')rect(-3,-6,6,1,colors.r);
    if(state==='feed'){
      stamp(['.yyyyy.','xrrrrrx','.xxxxx.'],entity.dir*7-3,0);
    }
    ctx.restore();
  }
  function garden(w,h,dt,animate) {
    const place=stage.dataset.place||'garden',scene=world.scenes[place];
    if(activePlace!==place)choosePlace(place,scene);
    const hour=document.getElementById('sun').value==='auto'?world.hourAt():({morning:7,day:13,evening:18,night:23}[root.dataset.sun]??world.hourAt());
    const manualMode=manual>0,work=stage.dataset.activity==='work';
    const rest=stage.dataset.activity==='rest'&&petTime<=0;
    const elapsed=300-(Number(stage.dataset.restEnd)-Date.now())/1000;
    const now=Date.now();
    const power=world.energy(friends.data.history,now);
    const free=!manualMode&&!work&&!rest&&petTime<=0;
    const rain=place==='garden'&&root.dataset.weather==='rain';
    if(!free||rain||hour<6||hour>=22||power<=45||!animate||t>=until)guest=null;
    if(free&&animate&&!rain&&hour>=6&&hour<22&&power>45&&t>=nextVisit){
      const distances={};
      for(const [id,p] of Object.entries(pets))distances[id]=Math.hypot(actor.x-p.x,actor.y-p.y);
      guest=world.invite(friends.data,distances,lastGuest);
      if(guest){
        lastGuest=guest;
        until=t+17;
        nextVisit=t+55;
      }else nextVisit=t+3;
    }
    const plan=manualMode?{goal:'craft',mode:scene.action}
      :work?{goal:'work',mode:place==='garden'||place==='tea'?'work':scene.action}
      :rest?world.breakPlan(elapsed)
      :world.freePlan(scene,hour,t,petTime>0?'clear':root.dataset.weather,power,guest);
    const shelter=plan.mode==='shelter';
    const mood=reward>0?'Vui vẻ':work?'Chăm chú':plan.mode==='sleep'?'Buồn ngủ':
      shelter?'Nghe mưa':plan.friend?'Háo hức':power<=45?'Thấm mệt':rest?'Thư giãn':'Thảnh thơi';
    const summary=mood+' · Năng lượng '+power+'/100';
    const badge=document.getElementById('actor-mood');
    if(badge.textContent!==summary){
      badge.textContent=summary;
      document.getElementById('energy').value=power;
      stage.dataset.mood=mood;
    }
    setGoal(actor,scene,plan.goal,scene[plan.goal],plan.mode,!animate);
    // A focus or manual action can reuse the same destination, but changes its posture.
    actor.mode=plan.mode;
    const moving=animate&&world.move(actor,dt,manualMode||work||shelter?260:90);
    if(!moving && plan.mode!=='idle'&&plan.mode!=='sleep') actor.dir=place==='tea'||place==='office'?-1:1;
    const companion=!moving&&plan.friend;
    if(companion)actor.dir=companion==='cat'?-1:1;
    let pose=reward>0?'cheer':moving?'walk':actor.mode;
    const labels={cat:'Mèo',dog:'Chó'};
    const states={};
    const ball={x:world.W*.52+42*Math.sin(t*1.6),y:world.H*scene.lane};
    const choices={};
    for(const [species,p] of Object.entries(pets)){
      const invited=petTime>0&&(!recipient||recipient===species);
      const base=world.petRoutine(hour,t,species);
      const joining=companion===species;
      const choice=shelter?'dry':joining?(species==='cat'?'pet':'play'):invited?visit:friends.decide(friends.data[species],species,place,hour,t,work,now,base);
      choices[species]=choice;
      const points=scene[species],side=species==='cat'?-1:1;
      const goal=choice==='sleep'?0:choice==='feed'?1:choice==='walk'?Math.floor((t+(species==='dog'?7:0))/7)%points.length:2;
      const close=choice==='near'||choice==='pet';
      const dest=shelter?[scene.porch[0]+side*.054,scene.porch[1]+.008]:joining?[(actor.x+(species==='cat'?-43:117))/world.W,(actor.y+7)/world.H]:close?[Math.max(.20,Math.min(.82,actor.x/world.W+side*.072)),Math.min(.91,actor.y/world.H+.05)]
        :choice==='play'?[ball.x/world.W+side*.045,ball.y/world.H]:points[goal];
      const target=joining?'break-'+species:choice+':'+goal+(choice==='play'?':'+Math.floor(t/4):close?':'+actor.target:'');
      setGoal(p,scene,target,dest,choice,!animate);
      if(!joining&&close&&!moving&&!p.path.length&&Math.abs(p.x-world.W*dest[0])>22)
        p.path=world.route(scene,p,world.point(dest));
      const walking=animate&&world.move(p,dt,invited||joining||shelter?235:species==='dog'?123:90);
      if(joining&&walking&&pose!== 'cheer')pose='idle';
      if(joining&&species==='dog'&&!walking){
        const q=(1-Math.cos(t*3))/2;
        ball.x=actor.x+32+(p.x-actor.x-48)*q;
        ball.y=actor.y-16-16*q*(1-q);
      }
      states[species]=walking?'walk':choice;
      if(!walking&&(shelter||choice==='feed'||close||choice==='play'))p.dir=side;
      if(invited&&!walking&&!credited.has(species)){
        credited.add(species);
        friends.save(species,visit);
      }
    }
    stage.dataset.pose=pose;
    stage.dataset.cat=states.cat;
    stage.dataset.dog=states.dog;
    stage.dataset.pet=petTime>0?(recipient?states[recipient]:Object.values(states).every(state=>state===visit)?visit:'walk'):states.cat;
    stage.dataset.actorX=actor.x.toFixed(1);stage.dataset.actorY=actor.y.toFixed(1);
    const status=document.getElementById('life-status');
    const petLabels={dry:'trú mưa',pet:'được vuốt ve',near:'ở bên bạn',sleep:'ngủ',play:'chơi',feed:'ăn',walk:'đi dạo'};
    const label=scene.name+' · '+poses[pose]+' · '+labels.cat+' '+petLabels[states.cat]+' · '+labels.dog+' '+petLabels[states.dog];
    if(status.textContent!==label)status.textContent=label;

    const mobile=window.matchMedia('(max-width:800px) and (min-height:541px)').matches;
    const fullScale=Math.max(w/world.W,h/world.H);
    const fit=mobile&&overview;
    if(fit){const matte=ctx.createLinearGradient(0,0,0,h);matte.addColorStop(0,'#2d202b');matte.addColorStop(.5,'#523a39');matte.addColorStop(1,'#2d202b');ctx.fillStyle=matte;ctx.fillRect(0,0,w,h)}
    const scale=fit?Math.min(w/world.W,h/world.H):mobile?Math.max(fullScale,w/world.W*1.4):fullScale;
    const targetX=fit?(w-scale*world.W)/2:Math.max(w-scale*world.W,Math.min(0,w*.50-actor.x*scale));
    const targetY=fit?(h-scale*world.H)/2:Math.max(h-scale*world.H,Math.min(0,h*.77-actor.y*scale));
    if(camX===undefined||!animate){camX=targetX;camY=targetY}
    else{camX+=(targetX-camX)*.16;camY+=(targetY-camY)*.16}
    // The entire world uses the same projection, so a camera move never detaches a sprite.
    worldTransform={x:camX,y:camY,scale};
    ctx.save();ctx.translate(camX,camY);ctx.scale(scale,scale);
    sceneImage(place);
    atmosphere(place,scene);
    if(place==='garden'){
      const flowers=Math.min(6,Math.floor(Number(stage.dataset.harvest||0)/3));
      for(let i=0;i<flowers;i++){
        ctx.save();ctx.translate(world.W*(.63+i*.046),world.H*.912);ctx.scale(2.25,2.25);
        stamp(['.yy.','yrry','.yy.','..g.','.ggl'],0,0);ctx.restore();
      }
      if(pose==='water'){
        glow(.61*world.W,.85*world.H,18,'#7feef33e');
      }
    }
    // Milestones remain even when completed tasks are later archived.
    const {days,focus}=friends.data;
    if(place==='garden'&&days.length){
      ctx.save();ctx.translate(359,436);ctx.scale(3,3);
      const growth=Math.min(days.length,7);
      rect(-1,-growth-4,2,growth+4,'#724632');
      stamp(['..ggg..','.glllg.','gglglgg','.ggggg.'],-3,-growth-6);
      if(growth>=3)stamp(['.p..p.','p..w.p','..p...'],-3,-growth-6);
      if(growth>=7)heart(0,-growth-8);
      ctx.restore();
    }
    if(place!=='garden'&&focus){
      for(let i=0;i<Math.min(focus,8);i++){
        const x=410+i*26,y=18+Math.sin(i*.44)*12;
        rect(x,y-32,2,32,'#6b432c');
        glow(x,y,19,'#ffd880b0');
        rect(x-5,y,12,12,'#a74629');rect(x-3,y+2,8,8,'#ffdb76');
      }
    }
    // Floor mats and bowls are world objects; actors render in y order.
    for(const [species,p] of Object.entries(pets))if(states[species]==='sleep')mat(p,species);
    if(Object.values(choices).includes('play')&&(companion!=='dog'||states.dog==='play')){
      ctx.save();ctx.translate(ball.x,ball.y-16*Math.abs(Math.sin(t*3)));ctx.scale(2.2,2.2);
      stamp(['.xx.','xwrx','xrrx','.xx.'],-2,-2);ctx.restore();
    }
    const sorted=[{entity:actor,draw:()=>drawActor(actor,pose,place)},...Object.entries(pets).map(([species,p])=>({entity:p,draw:()=>drawAnimal(p,species,states[species],ball)}))].sort((a,b)=>a.entity.y-b.entity.y);
    for(const item of sorted)item.draw();
    if(guest&&companion&&pose===plan.mode&&t>until-14&&t<until-11){
      ctx.save();ctx.translate(actor.x,actor.y-81);ctx.scale(2,2);heart(0,0);ctx.restore();
    }
    if(reward>0){
      ctx.save();ctx.translate(actor.x,actor.y-64-(2-reward)*7);ctx.scale(2,2);heart(0,0);ctx.restore();
    }
    ctx.restore();
  }
  function studioActors(w,h) {
    if(!motion)return;
    const element=room.querySelector('#desk-companion'),role=element?.dataset.actor||'explorer';
    const valid=['explorer','samurai','witch','knight'].includes(role)?role:'explorer';
    const standing=art('stand-'+valid,'workspace/studio/'+valid+'.webp'),walk=art('walk-'+valid,'workspace/v3/walk-'+valid+'.webp');
    const a=motion.actorAt(t),c=motion.catAt(t,root.dataset.seasonLight==='night');
    const canShow=ready('stand-'+valid)&&ready('walk-'+valid);
    room.dataset.lifeReady=String(canShow);
    room.dataset.actorState=a.walk?'walk':'idle';room.dataset.catState=c.walk?'walk':c.frame===5?'sleep':'rest';
    room.dataset.actorX=a.x.toFixed(4);room.dataset.catX=c.x.toFixed(4);
    if(canShow){
      const x=w*a.x,y=h*.885,hh=h*.293,mood=element?.dataset.mood;
      motion.shadow(ctx,x,y,h*.064,h*.014);
      if(a.walk)motion.atlas(ctx,walk,a.frame,4,160,208,x,y,hh*1.055,a.dir);
      else motion.image(ctx,standing,x,y-(mood==='celebrate'?Math.abs(Math.sin(t*7))*h*.012:0),hh,a.dir);
    }
    if(ready('cat')){
      const x=w*c.x,y=h*.90,hh=h*.116;
      motion.shadow(ctx,x,y,h*.065,h*.014,.40);
      motion.atlas(ctx,detailed.cat,c.frame,3,180,112,x,y,hh,c.dir)
    }
  }
  function studio(w,h) {
    const season = root.dataset.season;
    const summer = season==='summer';
    const color = {winter:'#fff',spring:'#ffaacb',autumn:'#ff9a40',summer:'#fff694'}[season] || '#fff';
    ctx.save();
    ctx.beginPath();
    ctx.rect(w*.35,h*.17,w*.50,h*.38);
    ctx.clip();
    for(let i=0;i<28;i++){
      const v=(i*.61+t*(.09+.015*(i%5)))%1;
      const x=w*(.35+(i*.157)%.50)+Math.sin(i+t)*3;
      const y=h*(.17+v*.38);
      ctx.globalAlpha=summer ? .55+.45*Math.sin(t*2+i) : .87;
      rect(x,y,season==='winter'?1:2,1,color);
      if (season==='spring'||season==='autumn') rect(x+1,y+1,1,1,color);
    }
    ctx.globalAlpha=1;
    for(let i=0;i<3;i++){
      const x=w*(.38+(t*.026+i*.035)%.53), y=h*(.21+i*.036)+Math.sin(t+i);
      const flap = Math.floor(t*4+i)%2;
      rect(x,y,2,1,ink);
      rect(x-2,y-flap,2,1,ink);
      rect(x+2,y-flap,2,1,ink);
    }
    ctx.restore();
    studioActors(w,h);
    if(room.querySelector('[data-mood="celebrate"]')) heart(w*.65,h*.55);
  }
  function paint() {
    clearTimeout(timer);
    if (!visible || document.hidden || !stage.clientWidth) {lastPaint=0;return;}
    const now=performance.now(),dt=lastPaint?Math.min(.14,(now-lastPaint)/1000):.06;lastPaint=now;
    const stopped = reduced.matches || root.dataset.deskMotion==='off' || root.dataset.life==='paused';
    const animate = !stopped && root.dataset.deskMotion!=='light' && document.body.dataset.view!=='focus';
    if (pause) for(const id of ['water','feed','play']) document.getElementById(id).disabled = stopped;
    const scale = room ? 1
      : 1.65;
    const w=Math.round(stage.clientWidth/scale), h=Math.round(stage.clientHeight/scale);
    if(canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    ctx.clearRect(0,0,w,h);
    if(!animate && pause) { manual=0; reward=0; petTime=0; }
    if(room) studio(w,h); else garden(w,h,dt,animate);
    if(animate) {
      petTime=Math.max(0,petTime-dt);
      t+=dt;
      reward=Math.max(0,reward-dt);
      if(!actor||actor.path.length===0) manual=Math.max(0,manual-dt);
      timer=setTimeout(paint,room?100:50);
    }
  }
  if(pause) {
    pause.onclick=()=>{
      const stop=root.dataset.life!=='paused';
      root.dataset.life=stop?'paused':'active';
      pause.textContent=stop?'▶':'❚❚';
      pause.setAttribute('aria-label',stop?'Tiếp tục chuyển động':'Dừng chuyển động');
      paint();
    };
    const water = document.querySelector('#water');
    document.addEventListener('pet-visit',e=>{
      visit=typeof e.detail==='string'?e.detail:e.detail.action;
      recipient=e.detail.id||null;
      credited.clear();
      petTime=9;
      document.dispatchEvent(new CustomEvent('valley-action',{detail:visit}));
      paint();
    });
    document.addEventListener('valley-change',()=>{if(activePlace!==stage.dataset.place){manual=0;petTime=0;}paint()});
    water.onclick=()=>{
      document.dispatchEvent(new CustomEvent('valley-action',{detail:stage.dataset.place==='library'?'page':'bell'}));
      manual=6;
      reward=0;
      paint();
    };
    const camera=document.getElementById('camera');
    camera.onclick=()=>{
      overview=!overview;
      camera.setAttribute('aria-pressed',String(overview));
      camera.textContent=overview?'Theo nhân vật':'Toàn cảnh';
      camX=camY=undefined;paint();
    };
    canvas.addEventListener('click',e=>{
      if(!worldTransform||root.dataset.life==='paused'||reduced.matches)return;
      const bounds=canvas.getBoundingClientRect(),x=((e.clientX-bounds.left)*canvas.width/bounds.width-worldTransform.x)/worldTransform.scale,y=((e.clientY-bounds.top)*canvas.height/bounds.height-worldTransform.y)/worldTransform.scale;
      const hit=Object.entries(pets||{}).find(([,p])=>Math.hypot(x-p.x,y-p.y+12)<38);
      if(hit){
        document.dispatchEvent(new CustomEvent('pet-visit',{detail:{id:hit[0],action:'pet'}}));
      }else{
        const target=world.point(world.scenes[activePlace].craft);
        if(Math.hypot(x-target.x,y-target.y+18)<90)water.click();
      }
    });
    document.addEventListener('garden-done',()=>{reward=2;paint();});
  }
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;paint();}).observe(stage);
  new ResizeObserver(paint).observe(stage);
  new MutationObserver(records=>{
    if (records.some(r=>r.attributeName==='data-activity')) manual=reward=0;
    paint();
  }).observe(room?root:stage,{attributes:true,attributeFilter:['data-desk-motion','data-season','data-activity','data-done','data-season-light','data-harvest']});
  new MutationObserver(paint).observe(document.body,{attributes:true,attributeFilter:['data-view']});
  reduced.addEventListener('change',paint);
  document.addEventListener('visibilitychange',paint);
  window.addEventListener('pageshow',paint);
})();
