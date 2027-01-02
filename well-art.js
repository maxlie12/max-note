(function(root){'use strict';
  // Generated original art, animated with local pixel-sized layers. No remote media.
  const W=768,H=512, TAU=Math.PI*2, duration=8;
  const images=['well','cave','portal','bell','sky-mask'];
  const assetURL=name=>'workspace/well/'+name+(name==='sky-mask'?'.png':'.webp')+'?rev=20270102-2';
  const phases={
    morning:{sky:['#749ec7','#f4d9af'],sun:'#fff5d0',tint:'#e7b87d',alpha:.26},
    day:{sky:['#4298d2','#b9e8e0'],sun:'#fff7cc',tint:'#b0e3c1',alpha:.25},
    evening:{sky:['#514482','#f49e72'],sun:'#ffce9e',tint:'#e18e72',alpha:.21},
    night:{sky:['#070e34','#172758'],sun:'#e5f2ff',tint:'#233c6b',alpha:.15}
  };
  const hash=(a,b)=>{let n=Math.imul(a,374761393)+Math.imul(b,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
  function pixel(g,col,x,y,w=1,h=1){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
  function disk(g,c,x,y,r,yr=r){for(let dy=-yr;dy<=yr;dy++){const dx=Math.floor(r*Math.sqrt(Math.max(0,1-(dy/yr)**2)));pixel(g,c,x-dx,y+dy,dx*2+1,1)}}
  function glow(g,x,y,r,col){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,col.slice(0,7)+'00');pixel(g,gr,x-r,y-r,r*2,r*2)}
  function wash(g,mode,col,alpha){g.save();g.globalCompositeOperation=mode;g.globalAlpha=alpha;pixel(g,col,0,0,W,H);g.restore()}
  function moveWater(g,img,box,t,rate=1){
    const [x,y,w,h]=box, offset=Math.floor((t/duration*rate*h)%h);
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.globalAlpha=.62;
    if(offset<h)g.drawImage(img,x,y,w,h-offset,x,y+offset,w,h-offset);
    if(offset>0)g.drawImage(img,x,y+h-offset,w,offset,x,y,w,offset);
    g.restore();
  }
  function ripples(g,img,t,box){
    const [x,y,w,h]=box;g.save();g.globalAlpha=.73;g.beginPath();g.rect(x,y,w,h);g.clip();
    for(let row=0;row<h;row+=3){const d=Math.round(Math.sin(t/duration*TAU*2+row*.21)*2.8);const rh=Math.min(3,h-row);g.drawImage(img,x,y+row,w,rh,x+d,y+row,w,rh)}
    g.restore();
  }
  function particles(g,t,kind){
    const count=kind==='well'?24:46;const time=t/duration*TAU;
    for(let i=0;i<count;i++){
      const x=80+hash(i,4)*608,y=kind==='well'?40+hash(i,6)*412:80+hash(i,6)*392;
      const px=x+Math.sin(time+hash(i,5)*TAU)*(4+hash(i,3)*15),py=y+Math.sin(time+hash(i,7)*TAU)*9;
      g.globalAlpha=.10+.68*((Math.sin(time*2+hash(i,8)*TAU)+1)*.5)**2;
      const color=kind==='cave'?'#d2f6fc':kind==='well'?'#b9ddce':'#e9ffc0';
      if(i%9===0){glow(g,px,py,10,color+'4d');pixel(g,color,px-2,py,5,1);pixel(g,color,px,py-2,1,5)}
      else pixel(g,color,px,py,i%7===0?2:1,i%7===0?2:1)
    }g.globalAlpha=1;
  }
  function makeRenderer(assets,makeCanvas){
    const sky=makeCanvas(W,H),s=sky.getContext('2d');
    function wellSky(g,phase,t){
      const p=phases[phase],time=t/duration*TAU;
      s.clearRect(0,0,W,H);
      const grad=s.createLinearGradient(0,0,0,325);grad.addColorStop(0,p.sky[0]);grad.addColorStop(1,p.sky[1]);pixel(s,grad,0,0,W,H);
      if(phase==='night'){
        for(let i=0;i<75;i++){let x=177+hash(i,43)*437,y=hash(i,44)*315;s.globalAlpha=.2+.75*(.5+.5*Math.sin(time*2+hash(i,45)*TAU));pixel(s,'#e5f1ff',x,y,i%13===0?2:1);if(i%17===0){pixel(s,'#c6dfff',x-2,y,5,1);pixel(s,'#c6dfff',x,y-2,1,5)}}
        s.globalAlpha=1;
      }else{
        for(let i=0;i<6;i++){let x=187+i*83+Math.sin(time+i*1.2)*13,y=55+i%3*67;s.globalAlpha=.28;disk(s,'#fff6e1',x,y,30,5);disk(s,'#fff6e1',x+16,y-4,16,6)}
        s.globalAlpha=1
      }
      const x=320+Math.sin(time)*21,y=105+Math.cos(time)*6,r=phase==='night'?25:29;
      glow(s,x,y,80,phase==='night'?'#b9d6ff60':'#fff0b980');disk(s,p.sun,x,y,r);
      if(phase==='night'){disk(s,'#c0d8ec',x-8,y+3,6,4);disk(s,'#bfd8eb',x+8,y-8,5);disk(s,'#d3e4ef',x+7,y+8,4);}
      s.save();s.globalCompositeOperation='destination-in';s.drawImage(assets['sky-mask'],0,0,W,H);s.restore();
      g.drawImage(sky,0,0);
    }
    return function render(g,view,phase,t){
      if(!assets[view]||!phases[phase]||(view==='well'&&!assets['sky-mask']))return false;
      t=((t%duration)+duration)%duration;
      g.save();g.setTransform(g.canvas.width/W,0,0,g.canvas.height/H,0,0);g.imageSmoothingEnabled=false;
      const img=assets[view];g.drawImage(img,0,0,W,H);
      if(view==='cave'){
        for(const box of [[377,137,42,112],[276,171,18,31],[232,223,24,37],[246,266,19,41],[319,278,22,32],[553,218,25,60],[404,286,43,80],[477,294,33,62]])moveWater(g,img,box,t,8);
        ripples(g,img,t,[246,391,360,94]);
      }else if(view==='portal'){
        moveWater(g,img,[196,203,17,29],t,5);moveWater(g,img,[209,248,22,36],t,6);
      }else if(view==='bell'){
        moveWater(g,img,[643,255,36,93],t,7);moveWater(g,img,[628,307,16,39],t,6);ripples(g,img,t,[188,363,521,110]);
      }
      const p=phases[phase];
      if(phase==='night'){
        if(view==='portal'||view==='bell')wash(g,'multiply',p.tint,.32);
      }else wash(g,'screen',p.tint,p.alpha);
      if(view==='well')wellSky(g,phase,t);
      if(view==='cave'){const fade=.24+.10*Math.sin(t/duration*TAU);g.globalAlpha=fade;glow(g,413,348,92,'#41c9f075');g.globalAlpha=1}
      if(view==='portal'){g.globalAlpha=.18+.07*Math.sin(t/duration*TAU);glow(g,429,349,135,'#fff4ac66');g.globalAlpha=1;}
      if(view==='bell'){g.globalAlpha=.38+.22*Math.sin(t/duration*TAU);glow(g,388,195,75,'#ffd98d50');g.globalAlpha=1}
      particles(g,t,view);g.restore();return true;
    };
  }
  const assets={}, states={};let renderer=null;
  const needed=view=>view==='well'?['well','sky-mask']:[view];
  function notify(){root.document.dispatchEvent(new Event('max-note-well-art-change'))}
  function loadOne(name){
    if(!images.includes(name)||states[name]||!root.document)return;
    states[name]='loading';const i=new Image();
    i.onload=()=>{assets[name]=i;states[name]='ready';notify()};
    i.onerror=()=>{states[name]='failed';notify()};
    i.src=assetURL(name);
  }
  function state(view){const ss=needed(view).map(n=>states[n]);return ss.includes('failed')?'failed':ss.every(v=>v==='ready')?'ready':'loading'}
  function draw(ctx,view,phase,t){
    needed(view).forEach(loadOne);
    if(state(view)!=='ready')return false;
    if(!renderer)renderer=makeRenderer(assets,(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c});
    return renderer(ctx,view,phase,t);
  }
  function retry(view){needed(view).forEach(n=>{if(states[n]==='failed')delete states[n];loadOne(n)})}
  root.MaxNoteWellArt={duration,makeRenderer,draw,state,retry,assetURL};
})(typeof window!=='undefined'?window:globalThis);
