import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

function workerFixture() {
  const handlers=new Map(), entries=new Map(), network=[], precache=[], waited=[];
  let impl=async request=>new Response('network', {headers:{'Cache-Control':'public, max-age=31536000, immutable'}});
  const cache={
    async match(request){const value=entries.get(typeof request==='string'?request:request.url);return value?.clone();},
    async put(request,response){entries.set(request.url,response);},
    async add(path){precache.push(path);}
  };
  const state={preloaded:false, claimed:false};
  vm.runInNewContext(read('public/sw.js'),{
    URL,Response,caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true},
    self:{location:new URL('https://example.zipbook.app/sw.js'),addEventListener:(key,fn)=>handlers.set(key,fn),skipWaiting:async()=>{},registration:{navigationPreload:{enable:async()=>{state.preloaded=true;}}},clients:{claim:async()=>{state.claimed=true;}}},
    fetch:async (req,opts)=>{network.push({url:req.url,opts});return impl(req,opts);}
  });
  async function lifecycle(type){let work;handlers.get(type)({waitUntil(p){work=p;}});await work;}
  async function request(path,mode='cors',preloadResponse){
    let response;const req={method:'GET',url:'https://example.zipbook.app'+path,mode,headers:new Headers()};
    handlers.get('fetch')({request:req,preloadResponse,respondWith(p){response=p;},waitUntil(p){waited.push(p);}});
    const result=await response;await Promise.all(waited.splice(0));return result;
  }
  return {entries,network,precache,state,lifecycle,request,setFetch(fn){impl=fn;}};
}

test('existing welcome content is independent of the theme query, and disabled while essential live state loads',()=>{
  const layout=read('app/book/layout.tsx'), page=read('app/book/page.tsx'), fallback=read('app/book/BookingLoading.tsx');
  assert.match(layout,/<Suspense[^]*?<ThemedBooking \/><\/Suspense>\{children\}/);
  assert.match(layout,/await customerThemeForPage/);
  assert.match(fallback,/client-home-welcome/);
  assert.match(fallback,/disabled>Make a booking/);
  assert.match(page,/useBookingEmbed\(embedView, true\)/);
  assert.match(page,/!loading && !error && procedures.length > 0 && businessInfo\?\.publicBookings !== false && !restoringSession/);
  assert.match(page,/disabled=\{!bookingReady\}/);
  const embed=read('app/book/useBookingEmbed.ts');
  assert.match(embed,/allowedEmbedParent\(policy,event.origin\)/);
  assert.match(embed,/event.source !== window.parent/);
});

test('installation does not precache dynamic documents or any API; activation enables navigation preload',async()=>{
  const w=workerFixture();await w.lifecycle('install');await w.lifecycle('activate');
  assert.ok(w.precache.includes('/offline.html'));
  assert.ok(w.precache.every(p=>!['/','/book','/installation'].includes(p)&&!p.startsWith('/api')));
  assert.equal(w.state.preloaded,true);assert.equal(w.state.claimed,true);
});

test('immutable Next assets are downloaded once, then reused without network; nonimmutable assets are not persisted',async()=>{
  const w=workerFixture();
  const first=await w.request('/_next/static/chunks/example-abcdef.js');
  assert.equal(await first.text(),'network');
  w.setFetch(async()=>{throw Error('offline');});
  assert.equal(await (await w.request('/_next/static/chunks/example-abcdef.js')).text(),'network');
  assert.equal(w.network.length,1);
  w.setFetch(async()=>new Response('development',{headers:{'Cache-Control':'no-store'}}));
  await w.request('/_next/static/chunks/dev.js');
  assert.equal(w.entries.has('https://example.zipbook.app/_next/static/chunks/dev.js'),false);
});

test('preloaded navigation is used without extra fetch, never cached, and offline returns only static fallback',async()=>{
  const w=workerFixture();
  const live=new Response('live',{headers:{'Content-Security-Policy':"frame-ancestors 'none'"}});
  assert.equal(await w.request('/book','navigate',Promise.resolve(live)),live);
  assert.equal(w.network.length,0);assert.equal(w.entries.size,0);
  const fromNetwork=await w.request('/book?embed=1','navigate',Promise.reject(Error('preload failed')));
  assert.equal(await fromNetwork.text(),'network');assert.equal(w.network.length,1);assert.equal(w.entries.size,0);
  const offline=new Response('offline message');
  w.entries.set('/offline.html',offline);w.entries.set('https://example.zipbook.app/book',new Response('stale booking'));
  w.setFetch(async()=>{throw Error('offline');});
  assert.equal(await (await w.request('/book','navigate')).text(),'offline message');
  for(const path of ['/api/availability','/api/bootstrap','/api/branding/icon','/api/client-login/session','/api/embed-frame-policy']) {
    await assert.rejects(w.request(path),/offline/);
    assert.equal(w.network.at(-1).opts.cache,'no-store');
  }
});

test('diagnostics identify phases without exposing account data; stored sessions are verified before use',()=>{
  const page=read('app/book/page.tsx'), tenant=read('lib/tenantRequest.ts');
  for(const mark of ['welcome-hydrated','tenant-context-settled','session-settled','booking-ready'])assert.ok(page.includes('zipbook-'+mark));
  for(const phase of ['zb_tenant_pool','zb_tenant_query','zb_tenant_lookup','zb_tenant_work'])assert.ok(tenant.includes(phase));
  assert.match(tenant,/response.headers.append\('Server-Timing'/);
  assert.match(page,/if \(cancelled\) return;\s+setClientSessionToken\(storedToken\)/);
  assert.match(page,/setTimeout\(\(\) => controller.abort\(\), 20000\)/);
});
