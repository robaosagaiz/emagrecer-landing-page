const DEFAULT_TIMEOUT = 15_000;

async function request(path, body, timeout = DEFAULT_TIMEOUT) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(path, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload?.fields?.[0]?.message || 'Não foi possível concluir agora.');
      error.fields = payload.fields || [];
      error.status = response.status;
      throw error;
    }
    return payload;
  } finally {
    window.clearTimeout(timer);
  }
}

export function startLolaChat() {
  return request('/api/lola/chat', { action: 'start' });
}

export function sendLolaMessage(message) {
  return request('/api/lola/chat', { action: 'message', message });
}

export function submitLolaHandoff(payload) {
  return request('/api/lola/handoff', payload);
}
