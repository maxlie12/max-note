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
  function pet(sprite,x,y,dir,walking) {
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.scale(dir,1);
    rect(-7,0,15,2,'#371d3855');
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
    if (mode==='water') {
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
    const action = reward>0?'cheer':manual>0?'water':work?'work':phase<6||phase>=11&&phase<17?'walk':'water';
    const a = w*.38, b = w*.62;
    const x = manual>0 ? b : work ? w*.5 : a+(b-a)*Math.min(1,phase/6,Math.max(0,(17-phase)/6));
    const dir = work||manual>0||phase<11 ? 1 : -1;
    const y = Math.min(h-7, Math.max(23,Math.round(h*.83)));
    const pot = (px,bloom) => {
      stamp(['...g...','.llggl.','..ggg..','xxxxxxx','xaaabbx','.xbbbx.','.xxxxx.'],Math.round(px)-3,y-6);
      if (bloom) stamp(['.rrr.','rpypr','.rrr.'],Math.round(px)-2,y-8);
    };
    const count = Number(stage.dataset.done || 0);
    pot(a-19,count>0);
    pot(b+19,count>1);
    if (manual>0) pot(b+19,true);
    stage.dataset.pose = action;
    person(x,y,dir,action);
    const sway = work ? 0 : Math.sin(t*.7);
    pet(cat,w*(.11+.055*sway),y+4,sway>0?-1:1,!work && Math.abs(sway)<.91);
    pet(dog,w*(.89+(work?0:.048*Math.cos(t))),y+2,work?-1:Math.sin(t)>0?1:-1,!work);
    if (reward>0) {
      heart(x,y-25-(2-reward)*5);
      heart(w*.89,y-15);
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
    pet(cat,w*(.851+walk*.065),h*.91,Math.cos(t*.52)>0?-1:1,Math.abs(walk)<.95);
    if(room.querySelector('[data-mood="celebrate"]')) heart(w*.735,h*.48);
  }
  function paint() {
    clearTimeout(timer);
    if (!visible || document.hidden || !stage.clientWidth) return;
    const stopped = reduced.matches || root.dataset.deskMotion==='off' || root.dataset.life==='paused';
    const animate = !stopped && root.dataset.deskMotion!=='light' && document.body.dataset.view!=='focus';
    if (pause) document.getElementById('water').disabled = stopped;
    const scale = room ? (stage.clientWidth>600?3:2)
      : Math.max(2,Math.min(6,Math.floor(stage.clientHeight/30),Math.floor(stage.clientWidth/118)));
    const w=Math.round(stage.clientWidth/scale), h=Math.round(stage.clientHeight/scale);
    if(canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    ctx.clearRect(0,0,w,h);
    if(!animate && pause) { manual=0; reward=0; }
    if(room) studio(w,h); else garden(w,h);
    if(animate) {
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
    water.onclick=()=>{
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
  }).observe(room?root:stage,{attributes:true,attributeFilter:['data-desk-motion','data-season','data-activity','data-done']});
  new MutationObserver(paint).observe(document.body,{attributes:true,attributeFilter:['data-view']});
  reduced.addEventListener('change',paint);
  document.addEventListener('visibilitychange',paint);
  window.addEventListener('pageshow',paint);
})();
