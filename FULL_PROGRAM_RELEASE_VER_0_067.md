# ZipBook Ver-0.067 — Performance & Loading Optimisation

Source baseline Ver-0.066.3. Release 30 November 2026.

- Browser Fetch Metadata identifying a top-level `/book` navigation skips the remote frame-policy lookup; its CSP explicitly denies framing. Iframe and ambiguous requests still perform the original fail-closed permission check. Admin unchanged.
- Bootstrap retrieves the same eight projections in one SQL statement through the existing RLS transaction. Public projection, authorisation and booking validation unchanged. No process-wide caching or schema changes.
- Client bootstrap and availability start concurrently, and settle together; superseded refreshes are aborted and client requests have a 20-second deadline. Admin refresh order retained. Booking button remains disabled until data is loaded successfully.
- Static viewport allows a Suspense loading shell before tenant theme resolution. Custom theme stays server-resolved; browser theme colour updated after hydration; manifest remains tenant-specific. Fonts load asynchronously after hydration (fallback may briefly appear). Both home logos share the same 192px request. Unnecessary demo status checks omitted on business hosts.
- Diagnostic headers: `zb_frame`, `zb_bootstrap_data`, `zb_availability_data` (the latter two measure work after tenant lookup). Logs: `[ZipBook performance] customer_theme_ms=...` (includes theme tenant lookup). Browser User Timing mark `zipbook-booking-data-settled`. No contact information or credentials logged by these changes.
- No SQL, environment changes or host-site code changes required. No live measurements or deployment performed. Streaming may be buffered by hosting or browser; nothing can display until the first HTML bytes arrive.

## Verification on Windows
Close dev server, clear `.next`, then `npm ci && npm run test:all && npm audit --omit=dev && npm run typecheck && npm run build`. Compare cold and warm navigation timings using DevTools Network, especially document Waiting (TTFB), bootstrap and availability. Verify public and staff views, tenant isolation, blocked/closed businesses, booking and demo flows, authorised/unauthorised embedding, and PWA behaviour. Full live Supabase and Netlify validation required.
