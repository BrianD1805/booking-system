import { APP_VERSION } from '@/lib/domains';

// Route-level fallback uses the existing welcome layout, not a blank page.
// Never guess the practice name/logo or enable a booking before live data.
export function BookingLoading() {
  return <main className="shell fresh-shell client-book-shell"><header className="client-home-topbar" aria-label="Client app header">
    <a className="client-home-brand" href="/book" aria-label="ZipBook client home"><img src="/api/branding/icon?size=192" alt="" width="44" height="44" /><span>ZipBook</span></a>
    <button className="client-login-icon-button" type="button" disabled><span aria-hidden="true">👤</span><strong>Login</strong></button>
  </header><section className="client-home-welcome" aria-labelledby="client-startup-title">
    <div className="client-home-icon-wrap" aria-hidden="true"><img src="/api/branding/icon?size=192" alt="" width="96" height="96" /></div>
    <p className="badge blue-badge">ZipBook · {APP_VERSION}</p>
    <h1 id="client-startup-title" className="hero-title clean-title">Welcome</h1>
    <p className="hero-copy tight-copy">Book your appointment quickly and clearly, with your details ready when you sign in.</p>
    <div className="client-home-actions"><button className="button primary large-cta" type="button" disabled>Make a booking</button></div>
    <p className="zb-book-connecting" role="status" aria-live="polite"><span className="zb-book-startup-spinner" aria-hidden="true"/>Connecting to the booking service…</p>
  </section></main>;
}
