'use strict';
(() => {
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const context = document.querySelector('.home-context');
  const lines = Array.from(document.querySelectorAll('.context-line'));
  const mark = document.querySelector('.home-method');
  if (!context || !mark || !lines.length) return;
  const chapters = Array.from(document.querySelectorAll('.scroll-chapter'), panel => ({
    panel, heading: panel.querySelector('h2'), detail: panel.querySelector('.chapter-detail')
  })).filter(({heading,detail}) => heading && detail);
  const clamp = n => Math.min(1, Math.max(0, n));
  const smooth = n => { n = clamp(n); return n*n*(3-2*n); };
  const set = (node, key, n) => node.style.setProperty(key, n.toFixed(3));
  let frame = null;
  function draw() {
    frame = null;
    if (media.matches) return;
    const vh = document.documentElement.clientHeight || innerHeight;
    const {top, height} = context.getBoundingClientRect();
    const stage = context.querySelector('.context-stage').getBoundingClientRect();
    set(context, '--spread', smooth((vh*.96-top)/(vh*.39)));
    let strength;
    if (getComputedStyle(context.querySelector('.context-stage')).position === 'sticky' && height > stage.height + 40) {
      const progress = clamp((vh*.25 - top) / (height - stage.height + vh*.17));
      strength = lines.map((_,i) => smooth((progress-i*.23)/.19));
    } else {
      strength = lines.map((line,i) => smooth((vh*(.86-i*.05)-line.getBoundingClientRect().top)/(vh*.19)));
    }
    const active = strength.reduce((latest, value, i) => value >= .12 ? i : latest, -1);
    lines.forEach((line,i) => {
      set(line, '--lit', strength[i]);
      set(line, '--cue', i === active ? smooth(strength[i]*2) : 0);
    });
    const markTop = mark.querySelector('.method-mark').getBoundingClientRect().top;
    set(mark, '--mark', smooth((vh*.83-markTop)/(vh*.45)));
    // Measure layout boxes, not the detail element's translated visual position.
    const remaining = document.documentElement.scrollHeight - vh - scrollY;
    const compact = document.documentElement.clientWidth <= 760;
    const snapshots = chapters.map(({panel, heading, detail}) => {
      const panelY = panel.getBoundingClientRect().top;
      const titleY = heading.getBoundingClientRect().top;
      // The detail box stays stationary; only its inner contents move.
      const detailY = detail.getBoundingClientRect().top;
      const start = compact ? vh*.91 : vh*.66;
      const end = compact ? vh*.68 : vh*.39;
      const entry = smooth((start - (compact ? detailY : titleY)) / (start - end));
      // The final chapter has less viewport travel than earlier chapters.
      const endOfPage = panel === chapters.at(-1).panel ? smooth(1 - remaining/(vh*.18)) : 0;
      const reveal = Math.max(entry,endOfPage);
      return {panel, reveal, frame: smooth((vh*.97 - panelY)/(vh*.50))};
    });
    snapshots.forEach(({panel,reveal,frame}) => {
      set(panel,'--detail',reveal);
      set(panel,'--chapter-frame',frame);
    });
    document.body.classList.add('scroll-story');
  }
  function schedule() {
    if (frame === null && !media.matches) frame = requestAnimationFrame(draw);
  }
  function sync() {
    if (media.matches) document.body.classList.remove('scroll-story');
    else schedule();
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule, {passive:true});
  addEventListener('pageshow', sync);
  media.addEventListener('change', sync);
  document.fonts?.ready.then(schedule);
  sync();
})();
