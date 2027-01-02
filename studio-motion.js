// Shared scene-space paths and frame selection; no storage or remote requests.
(function(root){'use strict';
  const mod=(n,d)=>((n%d)+d)%d,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const lerp=(a,b,t)=>a+(b-a)*clamp(t,0,1);
  const step=(t,start,end,a,b)=>({x:lerp(a,b,(t-start)/(end-start)),dir:b>a?1:-1,walk:true,frame:Math.floor((t-start)*8)%4});
  function actorAt(seconds){
    const t=mod(seconds,27);
    if(t<.8)return {x:.65,dir:-1,walk:false,frame:0};
    if(t<6.8)return step(t,.8,6.8,.65,.48);
    if(t<10)return {x:.48,dir:-1,walk:false,frame:0};
    if(t<17)return step(t,10,17,.48,.72);
    if(t<20)return {x:.72,dir:1,walk:false,frame:0};
    if(t<26)return step(t,20,26,.72,.65);
    return {x:.65,dir:-1,walk:false,frame:0};
  }
  function catAt(seconds,night=false){
    if(night)return {x:.84,dir:-1,walk:false,frame:5};
    const t=mod(seconds,24);
    if(t<.7)return {x:.84,dir:-1,walk:false,frame:4};
    if(t<6)return step(t,.7,6,.84,.76);
    if(t<10)return {x:.76,dir:-1,walk:false,frame:4};
    if(t<16)return step(t,10,16,.76,.90);
    if(t<19)return {x:.90,dir:1,walk:false,frame:4};
    if(t<23)return step(t,19,23,.90,.84);
    return {x:.84,dir:-1,walk:false,frame:4};
  }
  function shadow(g,x,y,rx,ry,alpha=.46){
    g.save();g.translate(x,y);g.scale(1,ry/rx);
    const gr=g.createRadialGradient(0,0,0,0,0,rx);gr.addColorStop(0,'rgba(48,29,24,'+alpha+')');gr.addColorStop(1,'rgba(48,29,24,0)');
    g.fillStyle=gr;g.beginPath();g.arc(0,0,rx,0,Math.PI*2);g.fill();g.restore();
  }
  function image(g,img,x,y,height,dir=-1){
    if(!img?.complete||!img.naturalWidth)return false;
    const w=height*img.naturalWidth/img.naturalHeight;g.save();g.translate(x,y);g.scale(dir===1?-1:1,1);g.imageSmoothingEnabled=false;g.drawImage(img,-w/2,-height,w,height);g.restore();return true;
  }
  function atlas(g,img,frame,cols,cw,ch,x,y,height,dir=-1){
    if(!img?.complete||!img.naturalWidth)return false;
    const w=height*cw/ch;g.save();g.translate(x,y);g.scale(dir===1?-1:1,1);g.imageSmoothingEnabled=false;
    g.drawImage(img,frame%cols*cw,Math.floor(frame/cols)*ch,cw,ch,-w/2,-height+6*height/ch,w,height);g.restore();return true;
  }
  root.MaxNoteMotion={actorAt,catAt,shadow,image,atlas};
})(typeof window!=='undefined'?window:globalThis);
