// Paste into DevTools Console in the actual booking document after startup.
// Read-only, local output; no URLs with queries, customer data or identifiers.
(() => {
  const ms = value => Math.round(value || 0);
  const timing = item => (item.serverTiming || []).filter(t => t.name.startsWith('zb_')).map(t => t.name + '=' + ms(t.duration) + 'ms').join(', ');
  const nav = performance.getEntriesByType('navigation')[0];
  const mode = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true ? 'installed' : window.parent !== window ? 'embedded' : 'browser';
  console.log('ZipBook startup mode:', mode);
  if (nav) console.table([{documentTTFB:ms(nav.responseStart),download:ms(nav.responseEnd-nav.responseStart),domReady:ms(nav.domContentLoadedEventEnd),workerStart:ms(nav.workerStart),server:timing(nav)}]);
  console.table(performance.getEntriesByType('paint').concat(performance.getEntriesByType('mark').filter(e=>e.name.startsWith('zipbook-'))).map(e=>({phase:e.name,ms:ms(e.startTime)})));
  console.table(performance.getEntriesByType('resource').flatMap(e=>{
    const path=new URL(e.name).pathname;
    if (/^\/api\/(bootstrap|availability|tenant-context|client-login\/session|embed-frame-policy|branding\/(icon|manifest))$/.test(path)) return [{resource:path,start:ms(e.startTime),end:ms(e.responseEnd),ttfb:ms(e.responseStart-e.requestStart),server:timing(e)}];
    if(path.startsWith('/_next/static/')) return [{resource:'Next static asset',start:ms(e.startTime),end:ms(e.responseEnd),transferBytes:e.transferSize,server:''}];
    return [];
  }));
})();
