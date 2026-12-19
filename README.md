## Ver-0.067.2 — Global Embed Loading Experience

Updated public HTML and React snippets render an opaque loading cover until the verified embedded welcome view is ready. Optional tenant-specific HTML/React connection hints are available in Website Integration, including for direct booking links. Existing host sites need to replace old widget code once; no changes to other website projects. Standalone and PWA performance from Ver-0.067.1 remains unchanged. No SQL or environment changes. See FULL_PROGRAM_RELEASE_VER_0_067_2.md.

## Ver-0.067.1 — Instant Welcome Screen

Booking content streams independently of theme resolution; authorised embeds reveal the welcome panel before booking-data readiness. Installed PWAs reuse immutable app assets without caching live data or access controls. Added startup timing diagnostics and browser profiling helper. No SQL or environment changes. See FULL_PROGRAM_RELEASE_VER_0_067_1.md.

## Ver-0.067 — Performance & Loading Optimisation

Standalone booking startup avoids the frame lookup only for confirmed top-level document requests (framing denied), batches settings reads, loads independent client requests concurrently, shows a server-rendered loading shell, and defers font downloads. Timing headers and logs support production measurement. No SQL or environment changes. See FULL_PROGRAM_RELEASE_VER_0_067.md.

## Ver-0.066.3 — Protected Booking App Background

The standard ZipBook canvas is shared across standalone Home, booking steps, time selection and confirmation. Client branding cannot change the app background. Embedded mode stays transparent; panels remain white. No SQL or environment changes. See FULL_PROGRAM_RELEASE_VER_0_066_3.md.

## Ver-0.066.2 — Website Installation, FAQs and Social Sharing

New `/installation` guide, copyable current integration examples, FAQs, permanent redirect from retired `/widget`, and original square social image. No SQL or environment changes. See FULL_PROGRAM_RELEASE_VER_0_066_2.md.

## Ver-0.066.1 — Public Demo Styling and Diary Preview

Shared public marketing styling, no landing-page login links, and an actual diary-component screenshot with fictional data. See FULL_PROGRAM_RELEASE_VER_0_066_1.md. No SQL or environment changes.

## Ver-0.066 — Public Landing Page Redesign

The public `/` marketing page now has an Inter-based responsive design, a clearly labelled illustrative diary, features, onboarding steps and demo/integration links. No changes to customer, staff or Platform layouts. No SQL or environment changes. See FULL_PROGRAM_RELEASE_VER_0_066.md.

## Ver-0.065.4 — Platform Business Information UX

Business onboarding details start collapsed, show chronological stages and use underlined business URLs. Existing actions and email status semantics retained. No new SQL or environment variables. See FULL_PROGRAM_RELEASE_VER_0_065_4.md.

## Ver-0.065.3 — Customer Branding Restrictions & Protected UI

Only primary/secondary buttons, Home background/corners and font are editable; existing logo upload remains. Legacy theme fields are ignored on read and removed on next save. No new SQL or environment variables. See FULL_PROGRAM_RELEASE_VER_0_065_3.md.

## Ver-0.065.2 — Website Embed UX Refinements

See FULL_PROGRAM_RELEASE_VER_0_065_2.md. Replace the generated public embed component on the host website.

## Ver-0.065.1 — Website Embed UX
Replace old public booking iframe snippets with the full HTML or React component from Website integration. No new SQL or environment variables. Run `npm ci && npm run test:all && npm audit --omit=dev && npm run typecheck && npm run build`.

## Ver-0.065 — Customer App Branding
Apply `supabase/zipbook_customer_theme_ver_0_065.sql` before deploy. Business owners can customise booking colours and fonts in Admin Settings.

# ZipBook Ver-0.064 — Business Onboarding & Staff Account Recovery

Apply `supabase/zipbook_staff_recovery_ver_0_064.sql` before deployment. See `FULL_PROGRAM_RELEASE_VER_0_064.md` for configuration and release notes.

```cmd
npm ci && npm run test:heartbeat && npm run test:booking-time && npm run test:scheduling && npm run test:saas && npm run test:tenants && npm run test:onboarding && npm run test:integration && npm run test:branding && npm run test:readiness && npm run test:procedure-ux && npm run test:diary-slots && npm run test:public-booking && npm run test:customer-accounts && npm run test:account-ux && npm run test:client-login-typecheck && npm run test:version && npm run test:demo-reset && npm run test:country-ux && npm run test:account-ux-patch && npm run test:account-ux-patch3 && npm run test:demo-ux && npm run test:real-demo && npm run test:demo-time && npm run test:demo-repeat && npm run test:demo-isolation && npm run test:account-ux-patch10 && npm run test:practice-time && npm run test:demo-branding && npm run test:booking-popup-ux && npm run test:booking-refinements && npm run test:platform-session-reset && npm run test:blue-branding && npm run test:staff-recovery && npm audit --omit=dev && npm run typecheck && npm run build
```

```cmd
git status && git add -A && git commit -m "ZipBook Ver-0.064 Business Onboarding and Staff Account Recovery" && git push origin main
```

## Previous release reference

# ZipBook Ver-0.063.16 — Blue branding and field borders

25 November 2026. Global default blue icon, blue corner accents and scrollbar, secondary outlined actions, thicker input borders. Existing business logos remain intact. No SQL or environment changes.

## Windows CMD tests

```cmd
npm ci && npm run test:heartbeat && npm run test:booking-time && npm run test:scheduling && npm run test:saas && npm run test:tenants && npm run test:onboarding && npm run test:integration && npm run test:branding && npm run test:readiness && npm run test:procedure-ux && npm run test:diary-slots && npm run test:public-booking && npm run test:customer-accounts && npm run test:account-ux && npm run test:client-login-typecheck && npm run test:version && npm run test:demo-reset && npm run test:country-ux && npm run test:account-ux-patch && npm run test:account-ux-patch3 && npm run test:demo-ux && npm run test:real-demo && npm run test:demo-time && npm run test:demo-repeat && npm run test:demo-isolation && npm run test:account-ux-patch10 && npm run test:practice-time && npm run test:demo-branding && npm run test:booking-popup-ux && npm run test:booking-refinements && npm run test:platform-session-reset && npm run test:blue-branding && npm audit --omit=dev && npm run typecheck && npm run build
```

## Separate Git deployment

```cmd
git status && git add -A && git commit -m "ZipBook Ver-0.063.16 Blue Branding and Input Borders" && git push origin main
```

Previous release: `FULL_PROGRAM_RELEASE_VER_0_063_15.md`.
