(() => {
  const root=document.documentElement, scene=$('garden-life');
  const settings='max-note-valley-v1';
  const scenes=Object.entries(MaxNoteWorld.scenes).map(([id,s])=>[id,s.name,s.label]);
  let index=0;
  try {
    const saved=JSON.parse(localStorage.getItem(settings)||'{}');
    index=Math.max(0,scenes.findIndex(s=>s[0]===saved.place));
    for(const k of ['sun','weather']) if([...$(k).options].some(o=>o.value===saved[k])) $(k).value=saved[k];
  }catch{}
  function light(){
    const hour=MaxNoteWorld.hourAt();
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
    const view=$('indoors');
    view.style.backgroundSize='200% 200%';
    view.style.backgroundPosition=(index%2?0:100)+'% '+(index>2?100:0)+'%';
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
  setInterval(()=>{if(root.dataset.sun!==light()) apply(false)},60000);
  apply(false);
})();
