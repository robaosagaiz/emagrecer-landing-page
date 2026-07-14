const ALLOWED_EVENTS = new Set([
  'landing_ready', 'cta_click', 'chat_open', 'chat_started', 'consultation_explained',
  'price_viewed', 'prebooking_completed', 'handoff_whatsapp', 'faq_open',
  'consent_update', 'clinical_safety_checkpoint', 'location_click', 'navigation_click',
]);

const ALLOWED_KEYS = new Set([
  'placement', 'destination', 'source', 'page_variant', 'product', 'currency', 'value',
  'faq_index', 'measurement', 'target', 'stage', 'result',
]);

// Defesa em profundidade e contrato verificável: estes campos nunca entram no dataLayer.
const BLOCKED_KEYS = new Set([
  'name', 'full_name', 'email', 'phone', 'whatsapp', 'cpf', 'birth_date', 'date_of_birth',
  'message', 'transcript', 'nivel_2', 'clinical_flags', 'conversation',
]);

function analyticsSafe(payload) {
  return Object.fromEntries(Object.entries(payload).filter(([key, value]) => (
    ALLOWED_KEYS.has(key)
    && !BLOCKED_KEYS.has(key)
    && ['string', 'number', 'boolean'].includes(typeof value)
  )));
}

export function trackEvent(event, payload = {}) {
  if (typeof window === 'undefined' || !ALLOWED_EVENTS.has(event)) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...analyticsSafe(payload) });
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
