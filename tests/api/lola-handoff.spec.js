import assert from 'node:assert/strict';
import test from 'node:test';
import { buildApp } from '../../server/index.js';
import { createStubModel } from '../../server/lib/modelClient.js';

const CONFIG = {
  env: 'test', previewMode: true, allowRealPii: false, provider: 'stub',
  sessionSecret: 'test-session-secret-at-least-32-characters',
  auditToken: 'test-audit-token', adapterMode: 'sandbox',
};

async function setup() {
  const app = await buildApp({ config: CONFIG, model: createStubModel(), serveStatic: false });
  await app.ready();
  const start = await app.inject({ method: 'POST', url: '/api/lola/chat', payload: { action: 'start' } });
  const cookie = start.headers['set-cookie'].split(';')[0];
  await app.inject({
    method: 'POST', url: '/api/lola/chat', headers: { cookie },
    payload: { action: 'message', message: 'Quero agendar com uma pessoa' },
  });
  return { app, cookie };
}

const valid = {
  idempotency_key: 'b62ee4f9-dcf2-4f9c-8646-b98485a63dd1',
  full_name: 'Pessoa Demonstração', whatsapp: '(27) 99999-9999', cpf: '529.982.247-25',
  email: 'demo@example.com', birth_date: '1990-05-15', consent: true,
  fictitious_data_confirmed: true,
};

test('valida CPF e não cria registro inválido', async (t) => {
  const { app, cookie } = await setup();
  t.after(() => app.close());
  const response = await app.inject({
    method: 'POST', url: '/api/lola/handoff', headers: { cookie },
    payload: { ...valid, cpf: '111.111.111-11' },
  });
  assert.equal(response.statusCode, 422);
  assert.equal(app.lolaStore.handoffs.size, 0);
  assert.match(JSON.stringify(response.json()), /CPF inválido/);
});

test('double submit simultâneo é idempotente e audit protegido contém zero PII', async (t) => {
  const { app, cookie } = await setup();
  t.after(() => app.close());
  const [first, second] = await Promise.all([
    app.inject({ method: 'POST', url: '/api/lola/handoff', headers: { cookie }, payload: valid }),
    app.inject({ method: 'POST', url: '/api/lola/handoff', headers: { cookie }, payload: valid }),
  ]);
  assert.deepEqual([first.statusCode, second.statusCode].sort(), [200, 201]);
  assert.equal(first.json().code, second.json().code);
  assert.equal([first.json().idempotent_replay, second.json().idempotent_replay].filter(Boolean).length, 1);
  assert.equal(app.lolaStore.handoffs.size, 1);

  const unauthorized = await app.inject({ method: 'GET', url: '/api/lola/preview-audit' });
  assert.equal(unauthorized.statusCode, 401);
  const authorization = `Basic ${Buffer.from('preview:test-audit-token').toString('base64')}`;
  const audit = await app.inject({ method: 'GET', url: '/api/lola/preview-audit', headers: { authorization } });
  assert.equal(audit.statusCode, 200);
  const serialized = JSON.stringify(audit.json());
  assert.match(serialized, /LP-/);
  assert.doesNotMatch(serialized, /Pessoa|demo@example|529982|99999|1990-05-15/);
});

test('preview rejeita PII sem confirmação de dado fictício', async (t) => {
  const { app, cookie } = await setup();
  t.after(() => app.close());
  const response = await app.inject({
    method: 'POST', url: '/api/lola/handoff', headers: { cookie },
    payload: { ...valid, fictitious_data_confirmed: false },
  });
  assert.equal(response.statusCode, 422);
  assert.equal(response.json().error, 'preview_requires_fictitious_data');
  assert.equal(app.lolaStore.handoffs.size, 0);
});

test('healthcheck é mínimo e same-origin bloqueia mutação cross-site', async (t) => {
  const { app } = await setup();
  t.after(() => app.close());
  const health = await app.inject({ method: 'GET', url: '/healthz' });
  assert.equal(health.statusCode, 200);
  assert.deepEqual(health.json(), { status: 'ok' });
  const blocked = await app.inject({
    method: 'POST', url: '/api/lola/chat', headers: { origin: 'https://evil.example', host: 'preview.example' },
    payload: { action: 'start' },
  });
  assert.equal(blocked.statusCode, 403);
});

test('rate limit não pode ser burlado rotacionando cookie falso', async (t) => {
  const app = await buildApp({ config: CONFIG, model: createStubModel(), serveStatic: false });
  await app.ready();
  t.after(() => app.close());
  const responses = [];
  for (let index = 0; index < 26; index += 1) {
    responses.push(await app.inject({
      method: 'POST',
      url: '/api/lola/chat',
      headers: {
        cookie: `lola_session=fake-${index}`,
        'x-forwarded-for': `198.51.100.${index}`,
      },
      payload: { action: 'start' },
    }));
  }
  assert.equal(responses.at(-1).statusCode, 429);
  assert.equal(responses.filter((response) => response.statusCode === 429).length, 1);
});
