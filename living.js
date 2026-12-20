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
  let visit='', petTime=0;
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
      stamp(['..xx...xxxxx..','.xwwxxxwwwwwx.','xwaawwwaaaawwx','xwxxwwwawwwwwx','.xxxxxxxxxxxx.'],-7,-4);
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
  function person(x,y,dir,mode) {
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.scale(dir,1);
    rect(-9,0,19,2,'#45233766');
    const step = mode==='walk' ? Math.floor(t*7)%3-1 : 0;
    feet(-4,-3,step);
    ctx.translate(0,-Math.abs(step)-(mode==='cheer'?3:0));
    stamp(farmer,-9,-21,Math.floor(t*6)%24===0);
    const beat=Math.floor(t*4)%2;
    if(mode==='read'){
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
    } else if(mode==='work') {
      stamp(['.....xxxxxxxxx','.....xsssssssx','.....xsssusssx','.....xsssssssx','xxxxxxxxxxxxxx','xbbbbbbbbbbbbx','xxxxxxxxxxxxxx','xax........xax','xax........xax','xax........xax','xxx........xxx'],0,-11);
      rect(2,-8-Math.floor(t*6)%2,3,2,colors.f);
    }
    ctx.restore();
  }
  function garden(w,h) {
    const phase = t%20;
    const work = stage.dataset.activity==='work';
    const place=stage.dataset.place||'garden';
    const inside=place!=='garden';
    const craft={library:'read',tea:'tea',atlas:'build',office:'work'}[place];
    const strolling = phase<6 || (phase>=11 && phase<17);
    let action=strolling?'walk':craft||'water';
    if(work) action='work';
    if(manual>0) action=craft||'water';
    if(reward>0) action='cheer';
    const a = w*.38, b = w*.62;
    const path=Math.min(1,phase/6,Math.max(0,(17-phase)/6));
    const x = inside ? w*(manual||work?.5:.44+.12*path) : manual>0 ? b : work ? w*.5 : a+(b-a)*path;
    const dir = work||manual>0||phase<11 ? 1 : -1;
    const y = Math.min(h-7, Math.max(23,Math.round(h*(inside?.96:.83))));
    const pot = (px,bloom) => {
      stamp(['...g...','.llggl.','..ggg..','xxxxxxx','xaaabbx','.xbbbx.','.xxxxx.'],Math.round(px)-3,y-6);
      if (bloom) stamp(['.rrr.','rpypr','.rrr.'],Math.round(px)-2,y-8);
    };
    const count = Number(stage.dataset.done || 0);
    if(!inside){
      const flowers=Math.min(6,Math.floor(Number(stage.dataset.harvest||0)/3));
      for(let i=0;i<flowers;i++){
        stamp(['.yy.','yrry','.yy.','..g.','.ggl'],w*(.31+i*.075),y+1);
      }
    pot(a-19,count>0);
    pot(b+19,count>1);
    if (manual>0) pot(b+19,true);
    }
    stage.dataset.pose = action;
    person(x,y,dir,action);
    const state=petTime>0?visit:work||root.dataset.sun==='night'||t%32>26?'sleep':'walk';
    stage.dataset.pet=state;
    const walk=state==='walk';
    const sway=walk?Math.sin(t*.7):0;
    const xCat=w*((inside?.26:.14)+.05*sway), xDog=w*((inside?.74:.86)+(walk?.05*Math.cos(t):0));
    pet(cat,xCat,y+2,walk&&Math.cos(t*.7)<0?1:-1,walk,state);
    pet(dog,xDog,y+2,walk&&Math.sin(t)<0?-1:1,walk,state);
    if(state==='feed') for(const px of [xCat+7,xDog-7]){
      stamp(['.yyyyy.','xrrrrrx','.xxxxx.'],px-3,y);
      heart(px,y-13);
    }
    if(state==='play'){
      const bounce=Math.abs(Math.sin(t*3));
      stamp(['.xx.','xwrx','xrrx','.xx.'],w*(.5+.28*Math.sin(t*1.5)),y-4-14*bounce);
    }
    if (reward>0) {
      heart(x,y-25-(2-reward)*5);
      heart(xDog,y-15);
    }
  }
  function studio(w,h) {
    const season = root.dataset.season;
    const summer = season==='summer';
    const color = {winter:'#fff',spring:'#ffaacb',autumn:'#ff9a40',summer:'#fff694'}[season] || '#fff';
    ctx.save();
    ctx.beginPath();
    ctx.rect(w*.38,h*.12,w*.49,h*.45);
    ctx.clip();
    for(let i=0;i<28;i++){
      const v=(i*.61+t*(.09+.015*(i%5)))%1;
      const x=w*(.38+(i*.157)%.49)+Math.sin(i+t)*3;
      const y=h*(.12+v*.45);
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
    const walk = Math.sin(t*.52);
    pet(cat,w*(.851+walk*.065),h*.91,Math.cos(t*.52)>0?-1:1,Math.abs(walk)<.95,root.dataset.seasonLight==='night'?'sleep':'walk');
    if(room.querySelector('[data-mood="celebrate"]')) heart(w*.735,h*.48);
  }
  function paint() {
    clearTimeout(timer);
    if (!visible || document.hidden || !stage.clientWidth) return;
    const stopped = reduced.matches || root.dataset.deskMotion==='off' || root.dataset.life==='paused';
    const animate = !stopped && root.dataset.deskMotion!=='light' && document.body.dataset.view!=='focus';
    if (pause) for(const id of ['water','feed','play']) document.getElementById(id).disabled = stopped;
    const scale = room ? (stage.clientWidth>600?3:2)
      : Math.max(2,Math.min(6,Math.floor(stage.clientHeight/30),Math.floor(stage.clientWidth/118)));
    const w=Math.round(stage.clientWidth/scale), h=Math.round(stage.clientHeight/scale);
    if(canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    ctx.clearRect(0,0,w,h);
    if(!animate && pause) { manual=0; reward=0; }
    if(room) studio(w,h); else garden(w,h);
    if(animate) {
      petTime=Math.max(0,petTime-.1);
      t+=.1;
      reward=Math.max(0,reward-.1);
      manual=Math.max(0,manual-.1);
      timer=setTimeout(paint,100);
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
      visit=e.detail;
      petTime=6;
      document.dispatchEvent(new CustomEvent('valley-action',{detail:visit}));
      paint();
    });
    document.addEventListener('valley-change',()=>{manual=0;petTime=0;paint()});
    water.onclick=()=>{
      document.dispatchEvent(new CustomEvent('valley-action',{detail:stage.dataset.place==='library'?'page':'bell'}));
      manual=4;
      reward=0;
      paint();
    };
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
