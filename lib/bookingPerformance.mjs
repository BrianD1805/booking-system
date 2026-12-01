// Browser-controlled Fetch Metadata. Missing/ambiguous metadata uses the old
// allowlist lookup. The fast path always DENIES framing; it never grants access.
export function isTopLevelBookingNavigation(headers) {
  return headers.get('sec-fetch-dest') === 'document' && headers.get('sec-fetch-mode') === 'navigate';
}
export async function loadInitialBookingData(bootstrap, availability) {
  // Both requests are independent and use the same host-scoped API boundary.
  // Wait for both to settle, even on failure, so retry cannot race an old load.
  const [settings, slots] = await Promise.allSettled([bootstrap(), availability()]);
  if (settings.status === 'rejected') throw settings.reason;
  if (slots.status === 'rejected') throw slots.reason;
  return [settings.value, slots.value];
}
