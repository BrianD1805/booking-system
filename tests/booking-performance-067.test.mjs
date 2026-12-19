import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isTopLevelBookingNavigation,loadInitialBookingData} from '../lib/bookingPerformance.mjs';
const read=p=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
test('only explicit top-level browser navigation qualifies; fast path always denies framing',()=>{
 for(const [dest,mode,expected] of [['document','navigate',true],['iframe','navigate',false],['frame','navigate',false],['document','cors',false],[null,null,false],['document',null,false]]) {
  const h=new Headers();if(dest)h.set('sec-fetch-dest',dest);if(mode)h.set('sec-fetch-mode',mode);assert.equal(isTopLevelBookingNavigation(h),expected);
 }
 const proxy=read('proxy.ts');assert.match(proxy,/pathname === '\/book' && isTopLevelBookingNavigation/);assert.match(proxy,/!standaloneBooking \? await websiteFramePolicy\(host,pathname,request\) : "frame-ancestors 'none'"/);assert.match(proxy,/safeRemoteFramePolicy\(policy\)/);
});
test('independent initial requests begin concurrently and return both results',async()=>{
 let resolveA,resolveB;const started=[];
 const pending=loadInitialBookingData(()=>{started.push('a');return new Promise(r=>resolveA=r);},()=>{started.push('b');return new Promise(r=>resolveB=r);});
 assert.deepEqual(started,['a','b']);resolveB('slots');resolveA('settings');assert.deepEqual(await pending,['settings','slots']);
});
test('failure waits for other request to settle and propagates the error',async()=>{
 let resolve;let settled=false;const pending=loadInitialBookingData(()=>Promise.reject(new Error('offline')),()=>new Promise(r=>resolve=r));
 const check=assert.rejects(pending,/offline/).then(()=>{settled=true;});await Promise.resolve();await Promise.resolve();assert.equal(settled,false);resolve([]);await check;assert.equal(settled,true);
});
test('eight bootstrap reads use one tenant-scoped statement without weakening public projection',()=>{
 const db=read('lib/db.ts').split('export async function getBootstrapData()')[1].split('export async function getBookings')[0];assert.equal((db.match(/database\.sql</g)||[]).length,1);assert.equal((db.match(/jsonb_agg\(to_jsonb\(q\)\)/g)||[]).length,8);assert.equal((db.match(/currentTenant\(\)\.practiceId/g)||[]).length,9);assert.match(db,/mapPractice\(practiceRows\[0\]\)/);assert.match(read('app/api/bootstrap/route.ts'),/adminView \? data : publicBootstrap\(data\)/);
});
test('loading shell streams outside theme await; remote fonts deferred and branding remains scoped',()=>{
 const layout=read('app/book/layout.tsx');assert.match(layout,/<Suspense fallback=\{<span id="zb-customer-theme-pending" hidden \/>\}><ThemedBooking \/><\/Suspense>\{children\}/);assert.doesNotMatch(layout,/generateViewport/);assert.match(layout,/await customerThemeForPage/);assert.match(layout,/DeferredFont href=\{fontUrl\}/);assert.match(read('app/book/BookingLoading.tsx'),/role="status"/);assert.match(read('app/globals.css'),/prefers-reduced-motion:reduce/);assert.doesNotMatch(read('app/globals.css'),/@import.*fonts\.googleapis/);assert.match(read('components/DeferredFont.tsx'),/useEffect/);
});
test('client refresh has a timeout and superseded results cannot update state; diagnostics are present',()=>{
 const hook=read('lib/useBookingDatabase.ts');assert.match(hook,/refreshController\.current\?\.abort\(\)/);assert.match(hook,/if \(!signal\?\.aborted\) setState/);assert.match(hook,/20000/);assert.match(hook,/loadInitialBookingData\(\(\)=>loadBootstrap\(signal\),\(\)=>loadBookings\(signal\)\)/);assert.match(hook,/zipbook-booking-data-settled/);assert.match(read('app/api/bootstrap/route.ts'),/Server-Timing/);assert.match(read('app/api/availability/route.ts'),/Server-Timing/);assert.match(read('lib/customerThemeRequest.ts'),/customer_theme_ms/);
});
