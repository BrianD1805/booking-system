import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEFAULT_THEME,COLOR_KEYS,normalizeStoredTheme,validateTheme,themeVariables} from '../lib/customerTheme.mjs';
import {extractStyleSuggestions} from '../lib/websiteStyleAnalysis.mjs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('background is protected on read, write, scan, preview and PWA manifest',()=>{
 const forged={...DEFAULT_THEME,primary:'#24594A',background:'#FF0000'};
 const clean={...DEFAULT_THEME,primary:'#24594A'};
 assert.deepEqual(validateTheme(forged),clean);assert.deepEqual(normalizeStoredTheme(forged),clean);
 assert.ok(!COLOR_KEYS.includes('background'));assert.ok(!Object.hasOwn(themeVariables(forged),'--zb-theme-bg'));
 assert.ok(!Object.hasOwn(extractStyleSuggestions('body{background:#FF0000}').theme,'background'));
 assert.doesNotMatch(read('app/book/customer-theme.css'),/--zb-theme-bg|--zipbook-app-canvas/);
 assert.doesNotMatch(read('components/admin/CustomerThemeCard.tsx'),/theme\.background|Home page background/);
 assert.doesNotMatch(read('app/api/branding/manifest/route.ts'),/theme\.background|manifest\.background_color\s*=/);
});
test('home and standalone booking canvases share the original gradient, panels stay white and embed stays transparent',()=>{
 const css=read('app/globals.css');
 assert.match(css,/--zipbook-app-canvas: radial-gradient\(circle at top left, rgba\(51, 102, 153, 0\.16\), transparent 30%\), linear-gradient\(135deg, #f8fbff 0%, #edf6ff 100%\)/);
 assert.match(css,/body \{[^}]*background: var\(--zipbook-app-canvas\)/);
 assert.match(css,/\.client-book-shell:not\(\.zb-book-embedded\) :is\(\.booking-workflow\.is-open,\.time-picker-popup,\.booking-success-page\) \{ background: var\(--zipbook-app-canvas\)/);
 assert.doesNotMatch(css,/\.booking-workflow\.is-open\s*\{\s*background: #fff/i);
 assert.match(css,/\.booking-workflow\.is-open > \.workflow-card \{ background: #fff !important/);
 assert.match(read('app/book/booking-embed.css'),/body:has\(\.zb-book-embedded\) \{\s*background: transparent !important/);
});
