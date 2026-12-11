'use strict';
// Preserve bookmarks and links shared before the single-page redesign.
(() => {
  const malay = document.documentElement.lang === 'ms-MY';
  const ext = malay ? '-bm.html' : '.html';
  const links = new Map([
    ['services', 'services'+ext], ['process','services'+ext+'#process'],
    ['who','services'+ext], ['enterprise','services'+ext], ['sdn-bhd','services'+ext],
    ['our-story','story'+ext+'#our-story'], ['quote','contact'+ext],
    ['sample','sample'+ext], ...['performance','position','cash','yearend','assets','tax'].map(id=>[id,'sample'+ext+'#'+id]),
    ['asset-table-label','sample'+ext+'#assets']
  ]);
  function follow(){
    const dest=links.get(location.hash.slice(1));
    if(dest)location.replace(dest);
  }
  follow();
  addEventListener('hashchange',follow);
})();
