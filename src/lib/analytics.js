const BLOCKED_KEYS = new Set([
  'name',
  'email',
  'phone',
  'message',
  'transcript',
  'nivel_2',
  'clinical_flags',
]);

function analyticsSafe(payload) {
  return Object.fromEntries(
    Object.entries(payload).filter(([key, value]) => (
      !BLOCKED_KEYS.has(key)
      && ['string', 'number', 'boolean'].includes(typeof value)
    )),
  );
}

export function trackEvent(event, payload = {}) {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event,
    ...analyticsSafe(payload),
  });
}

export function updateMeasurementConsent(enabled) {
  if (typeof window === 'undefined') return;
  window.gtag?.('consent', 'update', {
    ad_storage: enabled ? 'granted' : 'denied',
    analytics_storage: enabled ? 'granted' : 'denied',
    ad_user_data: enabled ? 'granted' : 'denied',
    ad_personalization: enabled ? 'granted' : 'denied',
  });
  trackEvent('consent_update', { measurement: enabled });
}

