# ZipBook Ver-0.067.2 — Global Embed Loading Experience

Source: Ver-0.067.1 full program package. 19 December 2026.

## Changes
- Common generator for public HTML and React / Next.js embed snippets: the original centered spinner is rendered in the host page with a fully opaque white cover over a normally rendered, eager iframe. No iframe display/visibility/opacity suppression. The cover prevents intermediate standalone layouts and iframe scrollbars showing through; the frame has inert, aria-hidden and tabindex=-1 until it is revealed.
- Remove the cover and apply the measured height in the same turn, only after the exact frame/source and tenant-origin-validated ready handshake and a positive finite height with contentReady=true. As in Ver-0.067.1, this indicates the authorized, compact embedded welcome view, not that all live booking data or saved-session validation has completed. The existing app continues to disable the booking button until booking data is ready.
- Keep the initial 240px frame height while covered, maintain the existing animation with reduced-motion support, and preserve the permanent direct booking fallback outside the cover. At eight seconds the spinner continues with a message pointing to the fallback; there is no timer-driven reveal. Renew the handshake on iframe load without resetting the timer or re-covering an acknowledged welcome. Continue initial hello retries until content-ready is received, even if the ready handshake arrived earlier.
- Existing height and wheel/viewport communication, allowed website permissions, referrer policy, tenant checks, staff diary snippets and booking/security behaviour are unchanged. Legacy host snippets remain protocol-compatible. Existing host integrations must replace their copied public snippet once to adopt the new loader; no website project has been edited by this release.
- Website Integration, Step 2 (Booking link and button): copy the optional tenant-specific HTML preconnect and DNS-prefetch snippet, or the React 19 / Next.js App Router connection-hints component. A validated business slug supplies the exact HTTPS origin, with no path, query string, secrets or extra data requests. Direct-link customers can copy the head hints without any iframe authorization. The public Installation guide shows placeholder examples and instructions.
- Install the HTML resource hints once in the shared website head, or save the React component as ZipBookConnectionHints.jsx and import/render it once in the root layout body. Do not install both or wait until the booking page is opened. The hint may perform DNS/TCP/TLS preparation before a booking click; it does not fetch booking pages/services, validate sessions or grant embedding access. It is optional; browsers may ignore or isolate connections, and the host should review its privacy information.
- No changes to the Ver-0.067.1 booking page, welcome layout, tenant resolution, branding, API performance, installed PWA asset-cache policy or startup markers. Only the normal release bump changes the service-worker cache key. The existing standalone and PWA performance improvements remain in place.
- No new SQL, dependencies, environment variables, host website changes or deployment.

## Test and deploy (Windows)
Test:
`npm ci && npm run test:all && npm run test:embed-loading && npm run test:performance && npm run test:version && npm audit --omit=dev && npm run typecheck && npm run build`

Deploy only after successful tests:
`git add -A && git commit -m "ZipBook Ver-0.067.2 Global Embed Loading Experience" && git push origin main`

## After publication
- Confirm Website Integration on two different tenants generates the correct public origin in both hints and snippets. Check that direct links and hints remain available without iframe permission and that embed snippets still require permission.
- On an already authorized test host, copy the new complete HTML or JSX widget from Website Integration and replace the old component only on the review route; keep any existing direct links, preconnect and hidden-page status. On a second test host, install the optional generated head hints; do not duplicate existing hints. Actual website editing is a separate project.
- Test with a fresh browser profile on desktop and mobile: only the spinner appears until the compact welcome view is ready; no raw standalone shell or intermediate iframe scrolling. Compare direct and embedded cold/warm load timings with Ver-0.067.1. The cover improves presentation, not actual network latency; there is no guaranteed time saving.
- Under throttling verify spinner remains visible and fallback stays accessible. Check blocked/unauthorized host, script restrictions, resizing, scrolling, login, guest booking and browser reduced motion. Check existing standalone and physical installed PWA cold/warm, offline recovery, branding and authentication. Invalid origin/source messages cannot reveal the frame.
- If the HTML block strips scripts or the handshake is denied, use the direct booking link. Do not loosen permissions to force the embed to work.

## Verification in the build environment
249 automated tests passed (including the full suite, the new actual HTML-script harness, server-rendered React snippets/resource hints and Ver-0.067.1 performance regressions). TypeScript and Next.js production build passed; the generated installation HTML includes both connection-hint examples. Production dependency audit: zero vulnerabilities. Compared against the original Ver-0.067.1 archive: booking page, embed hook, booking layout, proxy, server APIs and service-worker behaviour unchanged (normal cache version bump only). No live website, browser network-timing or physical installed-PWA test performed.
