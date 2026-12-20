(() => {
  const root=document.documentElement, scene=$('garden-life'), sky=$('sky');
  const ctx=sky.getContext('2d'), motion=matchMedia('(prefers-reduced-motion: reduce)');
  const settings='max-note-valley-v1';
  const scenes=[
    ['garden','Vườn nhà','Tưới cây',[0,0,1,1],[[.49,.46],[.72,.46]]],
    ['library','Thư viện','Đọc sách',[.396,.21,.203,.35],[[.32,.12],[.68,.12]]],
    ['atlas','Xưởng Atlas','Chế tạo',[.40,.18,.2,.21],[[.26,.10],[.71,.11]]],
    ['tea','Quán trà','Uống trà',[.26,.23,.5,.36],[[.15,.24],[.04,.7]]],
    ['office','Phòng làm việc','Gõ máy',[.37,.24,.27,.33],[[.30,.20],[.51,.13],[.78,.24]]]
  ];
  let index=0,frame=0,clockId,tw,th,x,y;
  try {
    const saved=JSON.parse(localStorage.getItem(settings)||'{}');
    index=Math.max(0,scenes.findIndex(s=>s[0]===saved.place));
    for(const k of ['sun','weather']) if([...$(k).options].some(o=>o.value===saved[k])) $(k).value=saved[k];
  }catch{}
  const still=()=>motion.matches || root.dataset.life==='paused';
  function resize(){
    const width=$('vista').clientWidth,height=$('vista').clientHeight;
    sky.width=Math.ceil(width/3);sky.height=Math.ceil(height/3);
    const size=Math.max(width/1672,height/941)*(index?1.016:1);
    const w=size*1672,h=size*941;
    const left=(width-w)*(index?.5:.54),top=(height-h)/2;
    Object.assign($('indoors').style,{backgroundSize:2*w+'px '+2*h+'px',
      backgroundPosition:(left-(index-1)%2*w)+'px '+(top-(index>2?h:0))+'px'});
    tw=w/3;th=h/3;x=left/3;y=top/3;
    draw();
  }
  function draw(){
    clearTimeout(clockId);
    if(document.hidden) return;
    const {sun,weather}=root.dataset;
    const W=sky.width,H=sky.height,night=sun==='night',rain=weather==='rain';
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle={morning:'#ffd78726',day:'#00000000',evening:'#ca432b42',night:'#101641b8'}[sun];
    ctx.fillRect(0,0,W,H);
    if(rain){ctx.fillStyle='#3449644d';ctx.fillRect(0,0,W,H)}
    const [,,,windowBox,lights]=scenes[index];
    const [a,b,c,d]=windowBox;
    ctx.save();
    ctx.beginPath();ctx.rect(x+a*tw,y+b*th,c*tw,d*th);ctx.clip();
    if(!index){
      for(let i=0;i<5;i++){
        const u=((frame*.004+i*.29)%1)*1.4-.2;
        const fog=ctx.createRadialGradient(u*W,H*.32,0,u*W,H*.32,W*.2);
        fog.addColorStop(0,'#fff7eb25');fog.addColorStop(1,'#fff0');
        ctx.fillStyle=fog;ctx.fillRect(0,H*.2,W,H*.22);
      }
      for(let i=0;i<25;i++){
        ctx.fillStyle='rgba(255,245,190,'+(.32+.3*Math.sin(frame*2+i))+')';
        ctx.fillRect(x+tw*(.76+(i*.037)%.18),y+th*(.69+(i*.017)%.08),3+i%6,1);
      }
    }
    if(night||weather!=='clear'){
      for(let i=0;i<150;i++){
        const px=x+tw*(a+c*((i*.618+Math.sin(frame+i)*.015+1)%1));
        const py=y+th*(b+d*((i*.321+frame*(rain?.73:weather==='snow'?.12:0))%1));
        if(weather==='clear' && py>y+th*(index?b+d*.55:.23)) continue;
        ctx.fillStyle=rain?'#c2e7ff9c':i%2?'#fff8cb':'#ffffffb0';
        ctx.fillRect(Math.round(px),Math.round(py),1,rain?5:1);
      }
    }
    ctx.restore();
    for(const [u,v] of lights){
      const lx=x+u*tw,ly=y+v*th,r=th*(.12+.007*Math.sin(frame*2+u));
      const glow=ctx.createRadialGradient(lx,ly,0,lx,ly,r);
      glow.addColorStop(0,night?'#ffcc78e8':'#ffe59c66');glow.addColorStop(1,'#ff992200');
      ctx.fillStyle=glow;ctx.fillRect(lx-r,ly-r,r*2,r*2);
    }
    if(night && !index) for(let i=0;i<24;i++){
      ctx.fillStyle=i%2?'#ffff85':'#ffff9977';
      ctx.fillRect(W*((i*.31)%1)+5*Math.cos(frame+i),H*(.55+(i*.157)%.39)+4*Math.sin(frame+i),1.4,1.4);
    }
    if(!still()){frame+=.1;clockId=setTimeout(draw,100)}
  }
  function light(){
    const hour=new Date().getHours();
    return $('sun').value!=='auto'?$('sun').value:hour<5||hour>=20?'night':hour<10?'morning':hour<17?'day':'evening';
  }
  function apply(save){
    const [place,,action]=scenes[index];
    root.toggleAttribute('data-inside',index>0);
    Object.assign(root.dataset,{place,sun:light(),weather:$('weather').value});
    scene.dataset.place=place;
    $('water').textContent=action;
    [...$('destinations').children].forEach((el,i)=>el.setAttribute('aria-pressed',i===index));
    if(save) try{localStorage.setItem(settings,JSON.stringify({place,sun:$('sun').value,weather:$('weather').value}))}catch{}
    resize();
    document.dispatchEvent(new Event('valley-change'));
  }
  scenes.forEach(([id,name],i)=>{
    const btn=document.createElement('button'),tile=document.createElement('i');
    tile.style.backgroundPosition=(i%2?0:100)+'% '+(i>2?100:0)+'%';
    btn.append(tile,name);
    btn.onclick=()=>{index=i;apply(true);$('places').close()};
    $('destinations').append(btn);
  });
  $('travel').onclick=()=>$('places').showModal();
  $('sun').onchange=$('weather').onchange=()=>apply(true);
  for(const id of ['feed','play']) $(id).onclick=()=>{
    $('places').close();
    document.dispatchEvent(new CustomEvent('pet-visit',{detail:id}));
  };
  document.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&!still()) $('vista').style.setProperty('--pan',(e.clientX/innerWidth-.5)*9+'px');
  });
  new ResizeObserver(resize).observe($('vista'));
  new MutationObserver(draw).observe(root,{attributes:true,attributeFilter:['data-life']});
  document.addEventListener('visibilitychange',draw);
  motion.addEventListener('change',draw);
  setInterval(()=>{if(root.dataset.sun!==light()) apply(false)},60000);
  apply(false);
})();
