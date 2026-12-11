'use strict';
const tabs=[...document.querySelectorAll('[data-tab]')];
const lang=document.querySelector('[data-language]');
function showReport(key,updateHash=false){
  if(!tabs.some(tab=>tab.dataset.tab===key))return false;
  tabs.forEach(tab=>{
    const active=tab.dataset.tab===key;
    tab.setAttribute('aria-pressed',String(active));
    document.getElementById(tab.dataset.tab).hidden=!active;
  });
  if(updateHash) history.replaceState(null,'','#'+key);
  if(lang) lang.hash=key;
  return true;
}
if(tabs.length){
  if(showReport(location.hash.slice(1))) requestAnimationFrame(()=>{document.querySelector('.samplebox').scrollIntoView();});
  tabs.forEach(tab=>tab.addEventListener('click',()=>showReport(tab.dataset.tab,true)));
  addEventListener('hashchange',()=>showReport(location.hash.slice(1)));
}
const form=document.getElementById('preview-form');
if(form){
  form.addEventListener('submit',event=>event.preventDefault());
  form.querySelector('[data-try]').addEventListener('click',()=>{
    if(form.reportValidity()){
      const status=document.getElementById('form-result');
      status.textContent=status.dataset.msg;
    }
  });
}
if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  document.documentElement.classList.add('has-observer');
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(e.isIntersecting){e.target.classList.add('is-shown');observer.unobserve(e.target);}
  }),{threshold:.12});
  document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
}
