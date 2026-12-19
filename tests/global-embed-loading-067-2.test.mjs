import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import {renderToString} from 'react-dom/server';
import * as reactDom from 'react-dom';
import {bookingHtmlSnippet,reactEmbedSnippet,bookingPreconnectSnippet,reactPreconnectSnippet,adminHtmlSnippet} from '../lib/embedPolicy.mjs';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const origin='https://example-practice.zipbook.app';
const ready={type:'zipbook:embed:ready'};
const measured={type:'zipbook:embed:height',height:650,contentReady:true};

// Execute the actual generated HTML script, not a reimplementation.
function fixture() {
  const listeners=new Map(), frameListeners=new Map(), timers=new Map(), intervals=new Map(), raf=new Map(), attrs=new Map(), sent=[], scroll=[];
  let id=0;
  const label={textContent:''}, loader={hidden:false,dataset:{},querySelector:()=>label};
  const frame={src:origin+'/book?embed=1',style:{height:'240px'},parentElement:{querySelector:()=>loader},contentWindow:{postMessage:(data,target)=>sent.push({data,target})},
    getBoundingClientRect:()=>({top:100,height:240}),setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k),scrollIntoView:()=>scroll.push('reveal'),
    addEventListener:(k,f)=>frameListeners.set(k,f),removeEventListener:k=>frameListeners.delete(k)};
  const window={innerHeight:800,addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k),
    setInterval:(fn,ms)=>{assert.equal(ms,600);intervals.set(++id,fn);return id;},clearInterval:k=>intervals.delete(k),
    setTimeout:(fn,ms)=>{assert.equal(ms,8000);timers.set(++id,fn);return id;},clearTimeout:k=>timers.delete(k),
    requestAnimationFrame:fn=>{raf.set(++id,fn);return id;},cancelAnimationFrame:k=>raf.delete(k),scrollBy:v=>scroll.push(v)};
  const document={currentScript:{previousElementSibling:{querySelector:()=>frame}}};
  const script=bookingHtmlSnippet('example-practice').match(/<script>\s*([\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(script,{window,document,URL,getComputedStyle:()=>({overflowY:'visible'})});
  return {loader,frame,attrs,timers,intervals,raf,scroll,sent,frameListeners,label,
    message(data,from=origin,source=frame.contentWindow){listeners.get('message')({data,origin:from,source});},
    retry(){for(const f of intervals.values())f();},
    timeout(){for(const [key,f] of [...timers]){timers.delete(key);f();}},
    flush(){for(const [key,f] of [...raf]){raf.delete(key);f(16);}}};
}
function renderComponent(code) {
  const {outputText,diagnostics}=ts.transpileModule(code,{fileName:'snippet.jsx',reportDiagnostics:true,compilerOptions:{jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  assert.equal(diagnostics.length,0);
  const exports={};
  // The generated JSX relies on an automatic JSX runtime in the consumer.
  // For this test enable the classic runtime by supplying React to the module.
  vm.runInNewContext(outputText,{exports,React,require:name=>{
    if(name==='react')return React;
    if(name==='react-dom')return reactDom;
    throw new Error('Unexpected snippet dependency: '+name);
  }});
  return renderToString(React.createElement(exports.default));
}

test('initial HTML and server-rendered React widget have opaque full-size cover and eager inaccessible frame',()=>{
  for(const slug of ['example-practice','another-clinic']) {
    for(const markup of [bookingHtmlSnippet(slug),renderComponent(reactEmbedSnippet(slug,'public'))]) {
      assert.match(markup,/\[data-zipbook-frame-wrap\]\{position:relative;width:100%;isolation:isolate;/);
      assert.match(markup,/\[data-zipbook-loading\]\{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;[^}]*pointer-events:auto;background:#fff/);
      assert.match(markup,/\[data-zipbook-loading\]\[hidden\]\{display:none!important;/);
      assert.match(markup,/data-zipbook-spinner[^>]*aria-hidden="true"/);
      assert.match(markup,/zipbook-loading-spin .85s linear infinite/);
      assert.match(markup,/prefers-reduced-motion:reduce/);
      assert.doesNotMatch(markup,/visibility:hidden|\[data-zipbook-loading\]\[data-state="slow"\]|frame\.style\.(?:visibility|display|opacity)\s*=/);
      const frame=markup.match(/<iframe[^>]+>/)[0];
      assert.ok(frame.includes('https://'+slug+'.zipbook.app/book?embed=1'));
      assert.match(frame,/loading="eager"/);assert.match(frame,/\binert\b/);assert.match(frame,/aria-hidden="true"/);assert.match(frame,/tabindex="-1"/i);
      assert.match(frame,/display:block/);
      assert.match(markup,/role="status"/);assert.match(markup,/Open booking page in a new tab/);
    }
  }
});

test('trusted handshake alone and intermediate measurements never expose or resize startup',()=>{
  const f=fixture();
  assert.equal(f.sent[0].target,origin);assert.equal(f.loader.hidden,false);assert.equal(f.attrs.get('inert'),'');
  f.message(measured);f.message(ready,'https://another-clinic.zipbook.app');f.message(ready,origin,{});f.message(measured);assert.equal(f.loader.hidden,false);
  f.message(ready);f.flush();f.message({...measured,contentReady:false});assert.equal(f.frame.style.height,'240px');assert.equal(f.loader.hidden,false);f.flush();
  f.message({type:'zipbook:embed:wheel',delta:300});f.message({type:'zipbook:embed:reveal'});assert.equal(f.raf.size,0);assert.equal(f.scroll.length,0);
  f.message(measured,'https://another-clinic.zipbook.app');f.message(measured,origin,{});f.message({...measured,height:NaN});assert.equal(f.loader.hidden,false);
  const count=f.sent.length;f.retry();assert.equal(f.sent.length,count+1);
  f.message(measured);assert.equal(f.frame.style.height,'650px');assert.equal(f.loader.hidden,true);assert.equal(f.attrs.size,0);assert.equal(f.timers.size,0);
  const done=f.sent.length;f.retry();assert.equal(f.sent.length,done);
  f.message({type:'zipbook:embed:height',height:310});assert.equal(f.frame.style.height,'310px');
});

test('slow or unavailable embedded app remains covered; late load cannot restart it',()=>{
  const f=fixture(), timer=[...f.timers.keys()][0];
  f.frameListeners.get('load')();assert.deepEqual([...f.timers.keys()],[timer]);
  f.timeout();assert.equal(f.loader.dataset.state,'slow');assert.equal(f.loader.hidden,false);assert.match(f.label.textContent,/directly/);assert.equal(f.attrs.get('inert'),'');
  f.frameListeners.get('load')();assert.equal(f.timers.size,0);assert.equal(f.loader.hidden,false);
  f.message(ready);f.message(measured);assert.equal(f.loader.hidden,true);
  f.frameListeners.get('load')();assert.equal(f.loader.hidden,true);assert.equal(f.timers.size,0);assert.equal(f.attrs.size,0);
  f.message(ready);const count=f.sent.length;f.retry();assert.equal(f.sent.length,count+1);
  f.message({...measured,height:450});assert.equal(f.frame.style.height,'450px');
  const done=f.sent.length;f.retry();assert.equal(f.sent.length,done);
});

test('both preconnect formats target only the validated tenant origin and never preload booking data',()=>{
  for(const slug of ['example-practice','another-clinic']) {
    const base='https://'+slug+'.zipbook.app';
    assert.equal(bookingPreconnectSnippet(slug),'<link rel="preconnect" href="'+base+'">\n<link rel="dns-prefetch" href="'+base+'">');
    const react=reactPreconnectSnippet(slug);
    assert.ok(react.includes('preconnect("'+base+'")'));
    assert.ok(react.includes('prefetchDNS("'+base+'")'));
    assert.doesNotMatch(react,/\/book|\/api|fetch\(|useEffect|iframe|crossOrigin|https:\/\/example-practice.zipbook.app\//);
    // React resource hints are actually emitted on server rendering.
    const rendered=renderComponent(react);
    assert.ok(rendered.includes('rel="preconnect"')&&rendered.includes('rel="dns-prefetch"')&&rendered.includes(base),rendered);
  }
  for(const slug of ['admin','https://other.example','x" onload="alert(1)','../other','bad.slug','ABC']) {
    assert.throws(()=>bookingPreconnectSnippet(slug));assert.throws(()=>reactPreconnectSnippet(slug));
  }
});

test('tenant-specific hints available alongside direct links without iframe permission; embed remains gated',()=>{
  const page=read('app/admin/integrations/page.tsx'), guide=read('app/installation/page.tsx');
  assert.match(page,/const slug=data\?\.tenantSlug/);
  assert.match(page,/content=\{bookingPreconnectSnippet\(slug\)\}\/>/);
  assert.match(page,/content=\{reactPreconnectSnippet\(slug\)\}\/>/);
  assert.match(page,/content=\{bookingHtmlSnippet\(slug\)\} disabled=\{!allowedPublic\}/);
  assert.match(page,/content=\{reactEmbedSnippet\(slug,'public'\)\} disabled=\{!allowedPublic\}/);
  assert.match(page,/site-wide HTML head/);assert.match(page,/before a customer selects a booking link/);assert.match(page,/Replace any older public embed snippet/);
  assert.match(guide,/bookingPreconnectSnippet\(exampleSlug\)/);assert.match(guide,/reactPreconnectSnippet\(exampleSlug\)/);assert.match(guide,/do not guarantee faster loading/);
  for(const code of [adminHtmlSnippet('example-practice'),reactEmbedSnippet('example-practice','admin')])assert.doesNotMatch(code,/data-zipbook-loading|preconnect|\?embed=1/);
  assert.doesNotMatch(read('app/book/page.tsx'),/bookingPreconnectSnippet|reactPreconnectSnippet/);
  assert.match(read('lib/embedPolicy.d.mts'),/export function bookingPreconnectSnippet\(slug: string\): string/);
  assert.match(read('lib/embedPolicy.d.mts'),/export function reactPreconnectSnippet\(slug: string\): string/);
});
