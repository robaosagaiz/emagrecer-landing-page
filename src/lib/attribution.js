const ATTRIBUTION_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'gclid',
  'gbraid',
  'wbraid',
  'fbclid',
];

const STORAGE_KEYS = {
  first: 'chamon_attribution_first_v1',
  last: 'chamon_attribution_last_v1',
};

function safeRead(key) {
  try {
    return JSON.parse(window.localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}

function safeWrite(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // A atribuição é complementar; o atendimento não pode falhar sem storage.
  }
}

function readCurrentTouch() {
  const params = new URLSearchParams(window.location.search);
  const touch = {};

  ATTRIBUTION_KEYS.forEach((key) => {
    const value = params.get(key);
    if (value) touch[key] = value.slice(0, 300);
  });

  return {
    ...touch,
    landing_path: window.location.pathname,
    captured_at: new Date().toISOString(),
  };
}

export function captureAttribution() {
  const current = readCurrentTouch();
  const hasCampaignData = ATTRIBUTION_KEYS.some((key) => current[key]);
  const existingFirst = safeRead(STORAGE_KEYS.first);

  if (!existingFirst) safeWrite(STORAGE_KEYS.first, current);
  if (hasCampaignData || !safeRead(STORAGE_KEYS.last)) {
    safeWrite(STORAGE_KEYS.last, current);
  }

  return getAttribution();
}

export function getAttribution() {
  return {
    first_touch: safeRead(STORAGE_KEYS.first),
    last_touch: safeRead(STORAGE_KEYS.last),
  };
}

