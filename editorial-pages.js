'use strict';
(() => {
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const scenes=Array.from(document.querySelectorAll('[data-offer], [data-report-explorer], .origin-band'));
 const rail=document.querySelector('.career-rail');
 const beats=rail ? [...rail.querySelectorAll('.career-beat')] : [];
 let raf=null;
 const clamp = x => Math.min(1,Math.max(0,x));
 const smooth = x => {const y=clamp(x);return y*y*(3-2*y);};
 const mark = (node,key,n) => node.style.setProperty(key,n.toFixed(3));
 function draw(){
  raf=null;
  if(media.matches)return;
  const h=document.documentElement.clientHeight || innerHeight;
  const positions=scenes.map(s=>s.getBoundingClientRect().top);
  const first=beats[0]?.getBoundingClientRect().top;
  const last=beats.at(-1)?.getBoundingClientRect().top;
  const playhead=h*.55;
  const active=beats.reduce((i,b,j)=>b.getBoundingClientRect().top<=playhead?j:i,0);
  scenes.forEach((s,i)=>mark(s,'--scene',smooth((h*.94-positions[i])/(h*.53))));
  if(rail&&beats.length){
   mark(rail,'--journey-progress',clamp((playhead-first)/Math.max(1,last-first)));
   beats.forEach((b,i)=>b.classList.toggle('is-current',i===active));
  }
  document.body.classList.add('motion-editorial');
 }
 function schedule(){if(raf===null&&!media.matches)raf=requestAnimationFrame(draw);}
 function sync(){
  if(!media.matches){schedule();return;}
  document.body.classList.remove('motion-editorial');
  rail?.style.removeProperty('--journey-progress');
  beats.forEach(b=>b.classList.remove('is-current'));
 }
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',schedule,{passive:true});
 addEventListener('pageshow',sync);
 media.addEventListener('change',sync);
 document.fonts?.ready.then(schedule);
 sync();
})();

/* Keep a service/story section in view when changing language. */
(() => {
 if (!document.body.matches('.page-services, .page-story')) return;
 const locale=document.querySelector('[data-language]');
 if(!locale) return;
 function syncLocale(){
  const id=location.hash.slice(1);
  locale.hash=/^(monthly|monthly-example|catch-up|year-end|statements|assets|tax|process|our-story|meet-the-founder)$/.test(id) && document.getElementById(id) ? id : '';
 }
 addEventListener('hashchange',syncLocale);
 syncLocale();
})();
