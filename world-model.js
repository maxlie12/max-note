// Authored positions in the original scene, independent of browser layout.
(function(root){
  const W=1000,H=562;
  const scenes={
    garden:{name:'Vườn nhà',label:'Tưới cây',action:'water',lane:.79,entry:[.51,.94],
      craft:[.565,.84],work:[.473,.73],rest:[.49,.65],meal:[.49,.65],look:[.43,.77],
      cat:[[.46,.67],[.41,.76],[.52,.80]],dog:[[.53,.89],[.44,.81],[.55,.76]],
      windows:[[0,0,1,.63]],lights:[[.49,.46],[.60,.46],[.72,.46]]},
    library:{name:'Thư viện',label:'Đọc sách',action:'read',lane:.86,entry:[.44,.89],
      craft:[.793,.785],work:[.793,.785],rest:[.31,.79],meal:[.31,.79],look:[.53,.73],
      cat:[[.33,.79],[.46,.82],[.61,.85]],dog:[[.6,.90],[.49,.88],[.29,.84]],
      windows:[[.40,.23,.20,.37],[.26,.22,.085,.27],[.65,.22,.085,.27]],lights:[[.32,.115],[.68,.115],[.965,.55]]},
    atlas:{name:'Xưởng Atlas',label:'Chế tạo',action:'build',lane:.88,entry:[.57,.91],
      craft:[.79,.80],work:[.79,.80],rest:[.47,.81],meal:[.47,.81],look:[.52,.77],
      cat:[[.47,.81],[.56,.86],[.68,.82]],dog:[[.57,.92],[.45,.88],[.70,.86]],
      windows:[[.405,.12,.20,.34],[.31,.28,.075,.22],[.63,.28,.075,.22]],lights:[[.26,.10],[.735,.10],[.077,.55],[.915,.54]]},
    tea:{name:'Quán trà',label:'Uống trà',action:'tea',lane:.86,entry:[.56,.90],
      craft:[.245,.86],work:[.56,.87],rest:[.45,.81],meal:[.245,.86],look:[.60,.77],
      cat:[[.34,.87],[.45,.91],[.60,.87]],dog:[[.70,.89],[.56,.89],[.45,.86]],
      windows:[[.26,.18,.50,.46]],lights:[[.156,.24],[.02,.75]]},
    office:{name:'Phòng làm việc',label:'Gõ máy',action:'work',lane:.87,entry:[.55,.91],
      craft:[.218,.785],work:[.218,.785],rest:[.77,.85],meal:[.77,.85],look:[.57,.78],
      cat:[[.72,.85],[.56,.84],[.43,.87]],dog:[[.45,.92],[.60,.88],[.76,.91]],
      windows:[[.37,.22,.27,.36],[.30,.24,.04,.30],[.68,.24,.04,.30]],lights:[[.30,.19],[.51,.135],[.78,.25]]}
  };
  function point(p){return {x:p[0]*W,y:p[1]*H}}
  const hourFormat=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'Asia/Ho_Chi_Minh'});
  function hourAt(date=new Date()){return Number(hourFormat.format(date))}
  function routine(scene,hour,seconds){
    if(hour>=22||hour<6)return {goal:'rest',mode:'sleep'};
    const phase=Math.floor(seconds/11)%4;
    if((hour===7||hour===12||hour===18)&&phase<2)return {goal:'meal',mode:'tea'};
    if(phase===0)return {goal:'look',mode:'idle'};
    if(phase===3)return {goal:'rest',mode:'idle'};
    return {goal:'craft',mode:scene.action};
  }
  function breakPlan(seconds){
    if(seconds<15)return {goal:'meal',mode:'tea'};
    if(seconds<40)return {goal:'look',mode:'stroke',friend:'cat'};
    if(seconds<70)return {goal:'look',mode:'fetch',friend:'dog'};
    return {goal:'rest',mode:'idle'};
  }
  function petRoutine(hour,seconds,species){
    const phase=(Math.floor(seconds/9)+(species==='cat'?0:2))%5;
    if(hour>=22||hour<6)return 'sleep';
    if((hour===7||hour===12||hour===18)&&phase===1)return 'feed';
    return phase===0||phase===4&&species==='cat'?'sleep':'walk';
  }
  function route(scene,start,end){
    const y=scene.lane*H;
    return [{x:start.x,y},{x:end.x,y},end].filter((p,i,a)=>Math.hypot(p.x-(i?a[i-1]:start).x,p.y-(i?a[i-1]:start).y)>1);
  }
  function move(entity,dt,speed){
    let budget=dt*speed, moving=false;
    while(entity.path.length&&budget>0){
      const p=entity.path[0],dx=p.x-entity.x,dy=p.y-entity.y,dist=Math.hypot(dx,dy);
      if(Math.abs(dx)>1)entity.dir=dx>0?1:-1;
      if(dist<=budget){entity.x=p.x;entity.y=p.y;budget-=dist;entity.path.shift()}
      else{entity.x+=dx/dist*budget;entity.y+=dy/dist*budget;budget=0}
      moving=true;
    }
    return moving&&entity.path.length>0;
  }
  const api={W,H,scenes,point,hourAt,breakPlan,routine,petRoutine,route,move};
  if(typeof module!=='undefined')module.exports=api;else root.MaxNoteWorld=api;
})(typeof window!=='undefined'?window:globalThis);
