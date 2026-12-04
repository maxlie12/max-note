(function(root){'use strict';
const SEASONS=['spring','summer','autumn','winter'],LIGHTS=['morning','day','evening','night'];
const KEY='max-note-season-v1';
const labels={spring:'Xuân',summer:'Hạ',autumn:'Thu',winter:'Đông',morning:'Sáng',day:'Ban ngày',evening:'Hoàng hôn',night:'Đêm'};
function seasonFor(month){return month>=2&&month<=4?'spring':month>=5&&month<=7?'summer':month>=8&&month<=10?'autumn':'winter'}
function lightFor(hour){return hour>=5&&hour<10?'morning':hour>=10&&hour<17?'day':hour>=17&&hour<20?'evening':'night'}
function normalize(input){return {season:SEASONS.includes(input?.season)?input.season:'auto',light:LIGHTS.includes(input?.light)?input.light:'auto'}}
root.MaxNoteSeasons={seasonFor,lightFor,normalize};if(!root.document)return;
const doc=root.document,$=id=>doc.getElementById(id),el=doc.documentElement,world=doc.querySelector('.season-world'),layers=Array.from(world.querySelectorAll('.season-layer'));
let prefs;try{prefs=normalize(JSON.parse(root.localStorage.getItem(KEY)||'null'))}catch{prefs=normalize(null)}
const season=$('season-choice'),light=$('season-light');season.value=prefs.season;light.value=prefs.light;
let current='',front=1;
function render(){const now=new Date(),s=prefs.season==='auto'?seasonFor(now.getMonth()+1):prefs.season,l=prefs.light==='auto'?lightFor(now.getHours()):prefs.light;
if(s!==current){const prev=front;front=1-front;layers[front].dataset.season=s;layers[front].classList.add('is-visible');layers[prev].classList.remove('is-visible');current=s;el.dataset.season=s;}
el.dataset.seasonLight=l;$('season-label').textContent=labels[s]+' · '+labels[l]+' · Phong cảnh minh họa, không phải thời tiết thực.';}
function save(){prefs=normalize({season:season.value,light:light.value});render();try{root.localStorage.setItem(KEY,JSON.stringify(prefs))}catch{$('season-label').textContent+=' Không lưu được tùy chọn.'}}
season.addEventListener('change',save);light.addEventListener('change',save);
for(const side of world.querySelectorAll('.season-edge')){for(let i=0;i<8;i++){const p=doc.createElement('i');p.style.setProperty('--x',((i*37+13)%91)+'%');p.style.setProperty('--delay',(-i*2.7)+'s');p.style.setProperty('--duration',(15+(i%4)*5)+'s');side.append(p)}}
render();let timer=0;function updateTimer(){clearInterval(timer);if(!doc.hidden){render();timer=setInterval(render,60000)}}doc.addEventListener('visibilitychange',updateTimer);root.addEventListener('pagehide',()=>clearInterval(timer));root.addEventListener('pageshow',updateTimer);updateTimer();
})(typeof window!=='undefined'?window:globalThis);
