'use strict';
(() => {
 const section=document.querySelector('.brand-statement');
 if(!section)return;
 const heading=section.querySelector('h2');
 const flight=section.querySelector('.brand-flight');
 const rail=section.querySelector('.brand-rail');
 const close=document.querySelector('.home-close');
 const entry=matchMedia('(prefers-reduced-motion:no-preference) and (forced-colors:none)');
 const pin=matchMedia('(min-width:1180px) and (min-height:620px) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
 const clamp=x=>Math.min(1,Math.max(0,x));
 const smooth=x=>x*x*(3-2*x);
 const lerp=(a,b,t)=>a+(b-a)*t;
 let raf=0;
 function draw(){
  raf=0;
  const h=document.documentElement.clientHeight;
  const w=document.documentElement.clientWidth;
  const top=section.getBoundingClientRect().top;
  const arrival=entry.matches?smooth(clamp((h*.88-top)/(h*.65))):1;
  section.style.setProperty('--fly',arrival.toFixed(3));
  section.style.setProperty('--fly-distance',Math.round((1-arrival)*Math.min(w*.36,460))+'px');
  const p=pin.matches?clamp((h*.15-top)/(h*.61)):0;
  if(!p){
   section.classList.remove('is-travelling');
   rail.dataset.state='rest';
   return;
  }
  const t=smooth(p);
  const b=heading.getBoundingClientRect();
  const x=lerp(b.left+b.width/2,25,t);
  const y=lerp(b.top+b.height/2,h*.53,t);
  const size=lerp(1,.23,1-Math.pow(1-t,1.55));
  const dock=smooth(clamp((p-.57)/.36));
  const fade=close?smooth(clamp((close.getBoundingClientRect().top-h*.56)/(h*.24))):1;
  flight.style.transform=`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translate(-50%,-50%) rotate(${(-90*t).toFixed(2)}deg) scale(${size.toFixed(4)})`;
  flight.style.opacity=String(1-dock);
  rail.style.opacity=String(dock*fade);
  rail.dataset.state=fade===0?'ended':p===1?'pinned':'turning';
  section.classList.add('is-travelling');
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(draw);}
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',schedule,{passive:true});
 addEventListener('pageshow',schedule);
 entry.addEventListener('change',schedule);
 pin.addEventListener('change',schedule);
 document.fonts?.ready.then(schedule);
 schedule();
})();
