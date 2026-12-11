'use strict';
(() => {
  const body = document.body;
  const targets = [...document.querySelectorAll('.service, .sample-spotlight, .founder-story, .contact')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let observer;
  function sync() {
    if (observer) observer.disconnect();
    body.classList.remove('chapter-motion');
    if (motion.matches || !('IntersectionObserver' in window)) return;
    body.classList.add('chapter-motion');
    observer = new IntersectionObserver(entries => entries.forEach(({isIntersecting,target}) => {
      if (!isIntersecting) return;
      target.classList.add('in-view');
      observer.unobserve(target);
    }), {threshold: .16});
    targets.filter(el => !el.classList.contains('in-view')).forEach(el=>observer.observe(el));
  }
  motion.addEventListener('change',sync);
  sync();
  const jumps = [...document.querySelectorAll('.service-jumps a')];
  if(jumps.length){
    const indicate = () => jumps.forEach(link => {
      if(link.hash === location.hash) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    addEventListener('hashchange',indicate);
    indicate();
  }
  const tabs = [...document.querySelectorAll('[data-tab]')];
  tabs.forEach(tab => {
    const panel = document.getElementById(tab.dataset.tab);
    if (!panel) return;
    panel.dataset.reportPanel = '';
    tab.addEventListener('click', () => {
      if (!motion.matches) panel.dataset.switched = '';
    });
  });
})();
