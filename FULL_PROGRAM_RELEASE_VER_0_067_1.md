# ZipBook Ver-0.067.1 — Instant Welcome Screen

Source: Ver-0.067 full program package. 19 December 2026.

## Investigation
- Verified the published original /book reports Ver-0.067 and eventually enables Make a booking. The browser available for development did not expose Performance/Network timing values, and no production database access was used. Browser JavaScript/paint and installed-app cold/warm timings remain to be established. Do not claim a specific speed improvement from source inspection.
- Confirmed source dependencies: the booking layout awaited tenant resolution + theme query before rendering the full page; the iframe readiness signal required bootstrap, availability and tenant context to finish; the service worker fetched both JS/CSS assets and cached public documents network-first and pre-fetched /book on installation.
- Initial booking-data requests already ran in parallel. The iframe performs an additional authenticated parent-origin allowlist lookup; this remains intentionally fail-closed. Saved sessions require live validation. Fresh tenant branding and first HTML bytes depend on the network.

### Live Ver-0.067 HTTP baseline
Read-only requests on 19 December 2026; two samples per endpoint using a fresh curl HTTPS invocation with browser Fetch Metadata (no account credentials). All returned HTTP 200. These are cloud-executor measurements, not an end-user browser benchmark. First byte includes connection setup; the frame and data headers are server measurements.

| Route | TTFB seconds | Server phase seconds |
|---|---|---|
| Direct ZipBook | 3.18–6.57 | not supplied |
| Business booking (top-level) | 2.79–5.01 | frame 0.00 |
| Business booking (iframe) | 3.84–4.66 | frame 1.21–1.41 |
| Public bootstrap | 3.08–3.18 | bootstrap data 0.48–0.51 |
| Public availability | 3.14–4.02 | availability data 0.48–0.51 |
| Tenant context | 2.56–4.20 | not supplied |

Direct connection/pretransfer took 2.46–4.86s; iframe connection/pretransfer took 2.05–2.66s. Separate request timings are not additive: client data requests run concurrently and real browsers reuse connections. The frame check is a measured server-side cost and remains required for embedding. Existing data-phase timings exclude tenant resolution/pool acquisition; new diagnostics separate those costs. No matching post-release live measurements yet.

## Changes
- The existing welcome layout can stream independently of custom theme resolution; the server still resolves and validates tenant-specific themes. Neutral decorative corners while the theme is pending; business name/logo arrive as soon as their live requests finish, without guessing a business identity. Route fallback retains the welcome layout and disabled controls.
- The iframe signals visible welcome content after the existing authorized handshake, not only when booking data settles. Existing host snippets need no changes. Make a booking remains disabled while live settings/availability or saved-session validation is pending, on data errors, when no services are available, or when the business is closed. Existing account actions are disabled only while startup session validation is underway.
- Installed PWA: cache-first for production immutable Next.js assets only; navigation preload where supported; no duplicated /book document fetch at install. All document requests are network-first with a static, non-interactive offline fallback. Do not persist booking data, customer session responses, tenant branding, dynamic manifests or iframe permissions in CacheStorage. Existing push handlers retained; service worker uses new release cache.
- Tenant request Server-Timing includes pool acquisition, tenant resolver SQL, total lookup and downstream work, alongside existing frame/bootstrap/availability measures. Browser marks record welcome hydration, tenant context settled, session settled, booking ready, and data settles. No credentials, booking details, URLs with query strings or patient data included in the diagnostic helper.
- No Supabase SQL, schema, environment variable, host website change, or approved permanent visual layout change.

## Before and after deployment: measure (not just visually)
Open the direct booking route, an authorised embedded route and installed PWA (desktop and mobile). Record first visit (fresh private window), reload, installed app cold launch, warm resume and a slow/offline launch. Test signed-out and previously signed-in cases. Compare medians of at least three independent runs under similar network conditions. Keep DevTools Disable cache OFF for warm/PWA measurements. For first-visit measurements use a separate fresh profile/private window rather than clearing an existing customer's data.
- Browser DevTools Network: document Waiting/TTFB, server timing, Next JS/CSS, branding, tenant-context, bootstrap, availability, session; distinguish first contentful paint from button readiness.
- In the DevTools Console for the actual booking document (choose the frame context for embedded views), run the contents of scripts/booking-startup-timing.js after the welcome loads. Output depends on browser support and available timing entries. It only reads performance entries and does not contact any service. The baseline Ver-0.067 will not have the newer marks or resolver timing columns.
- Compare Server-Timing zb_frame, zb_tenant_pool, zb_tenant_query, zb_tenant_lookup, zb_tenant_work, zb_bootstrap_data and zb_availability_data. Pool includes connection acquisition/wait, not necessarily a fresh TCP connection.
- Goal: visible welcome within 1s and booking ready within 2s on normal connection, not guaranteed. Cold Netlify/Supabase, embedding permissions, JS and network may still dominate. On slow links the temporary welcome may appear before the business-specific theme/name/logo.

## Windows
Test: npm ci && npm run test:all && npm run test:performance && npm run test:version && npm audit --omit=dev && npm run typecheck && npm run build
Deploy only once tests pass: git add -A && git commit -m "ZipBook Ver-0.067.1 Instant Welcome Screen" && git push origin main
Verify direct, authorized and unauthorized embedded access, branding, login, guest booking, update/cancellation, inactive/unpublished tenant, installed PWA update, offline recovery, and Admin/diary. No live deployment performed.

## Verification in the build environment
244 automated tests passed, TypeScript and Next.js production build passed, npm audit --omit=dev reported zero vulnerabilities. Attempting to serve the local production build hit an environment network-interface error; no local browser or live database integration test completed. Physical installed PWA testing and post-deploy timings must still be verified.
