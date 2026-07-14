import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function stubWindowOpen(page) {
  await page.evaluate(() => {
    window.__openedUrl = '';
    window.open = (url) => { window.__openedUrl = String(url); return null; };
  });
}

async function dismissConsent(page) {
  const button = page.getByRole('button', { name: 'Somente necessários' });
  if (await button.isVisible()) await button.click();
}

test('desktop exibe dois caminhos e conclui pré-agendamento sem PII no navegador', async ({ page }) => {
  const consoleText = [];
  page.on('console', (message) => consoleText.push(message.text()));
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.goto('/?utm_source=qa&utm_campaign=sprint-a', { waitUntil: 'domcontentloaded' });
  await dismissConsent(page);
  await stubWindowOpen(page);

  await expect(page.getByText('Ambiente de demonstração — use dados fictícios')).toBeVisible();
  const hero = page.locator('#topo');
  await expect(hero.getByRole('button', { name: /Falar direto no WhatsApp/ })).toBeVisible();
  await expect(hero.getByRole('button', { name: /Entender antes com a Lola/ })).toBeVisible();
  await hero.getByRole('button', { name: /Falar direto no WhatsApp/ }).click();
  const directUrl = await page.evaluate(() => window.__openedUrl);
  expect(decodeURIComponent(directUrl)).toContain('wa.me/5527999684359');
  expect(decodeURIComponent(directUrl)).toContain('Olá! Gostaria de saber mais informações sobre o protocolo de emagrecimento.');
  expect(directUrl).not.toContain('LP-');

  await hero.getByRole('button', { name: /Entender antes com a Lola/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Lola' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Além do peso em si, o que mais fez você pensar que agora era a hora de cuidar disso?')).toBeVisible();
  await expect(dialog.getByText(/R\$ 500/)).toHaveCount(0);

  const message = dialog.getByRole('textbox', { name: 'Sua mensagem' });
  await message.fill('Quero emagrecer para acompanhar meus filhos');
  await message.press('Enter');
  await expect(dialog.locator('.chat-message--assistant').filter({ hasText: /família|filhos|disposição/i }).last()).toBeVisible();
  await expect(dialog.getByText(/R\$ 500/)).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Sim, pode me explicar' }).click();
  await expect(dialog.getByText(/Consulta Integrada Chamon dura cerca de 2 horas/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Sim, faz sentido' }).click();
  await expect(dialog.getByText(/investimento de R\$ 500/)).toBeVisible();

  await dialog.getByRole('textbox', { name: 'Nome completo' }).fill('Pessoa Demonstração');
  await dialog.getByRole('textbox', { name: 'WhatsApp' }).fill('(27) 99999-9999');
  await dialog.getByRole('textbox', { name: 'CPF' }).fill('529.982.247-25');
  await dialog.getByRole('textbox', { name: 'E-mail' }).fill('demo@example.com');
  await dialog.getByLabel('Data de nascimento').fill('1990-05-15');
  await dialog.getByRole('checkbox', { name: /Autorizo o cadastro/ }).check();
  await dialog.getByRole('checkbox', { name: /dados fictícios/ }).check();
  await dialog.getByRole('button', { name: 'Enviar dados para a equipe' }).click();

  await expect(dialog.getByText('Dados recebidos. A equipe vai consultar a disponibilidade e concluir o agendamento com você.', { exact: true })).toBeVisible();
  const code = await dialog.locator('.chat-complete strong').textContent();
  expect(code).toMatch(/LP-\d{6}-[A-F0-9]{6}/);
  await dialog.getByRole('button', { name: /Continuar no WhatsApp/ }).click();
  const handoffUrl = decodeURIComponent(await page.evaluate(() => window.__openedUrl));
  expect(handoffUrl).toMatch(/Olá! Código: LP-\d{6}-[A-F0-9]{6}$/);
  expect(handoffUrl).not.toContain('Pessoa');
  expect(handoffUrl).not.toContain('529');

  const privacySnapshot = await page.evaluate(() => ({
    localStorage: JSON.stringify({ ...localStorage }),
    sessionStorage: JSON.stringify({ ...sessionStorage }),
    url: location.href,
    dataLayer: JSON.stringify((window.dataLayer || []).map((item) => (
      item && typeof item === 'object'
        ? Object.fromEntries(Object.entries(item).filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value)))
        : item
    ))),
  }));
  for (const serialized of Object.values(privacySnapshot)) {
    expect(serialized).not.toContain('Pessoa Demonstração');
    expect(serialized).not.toContain('demo@example.com');
    expect(serialized).not.toContain('529.982.247-25');
    expect(serialized).not.toContain('(27) 99999-9999');
    expect(serialized).not.toContain('1990-05-15');
  }
  expect(consoleText.join('\n')).not.toContain('demo@example.com');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test('mobile mantém WhatsApp imediato e Lola acima da dobra sem overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await dismissConsent(page);
  const hero = page.locator('#topo');
  await expect(hero.getByRole('button', { name: /Falar direto no WhatsApp/ })).toBeVisible();
  await expect(hero.getByRole('button', { name: /Entender antes com a Lola/ })).toBeVisible();
  const directBox = await hero.getByRole('button', { name: /Falar direto no WhatsApp/ }).boundingBox();
  const lolaBox = await hero.getByRole('button', { name: /Entender antes com a Lola/ }).boundingBox();
  expect(directBox.y + directBox.height).toBeLessThanOrEqual(844);
  expect(lolaBox.y + lolaBox.height).toBeLessThanOrEqual(844);
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  const nav = page.getByRole('navigation', { name: 'Navegação mobile' });
  await expect(nav.getByRole('button', { name: 'Falar direto no WhatsApp' })).toBeVisible();
  await expect(nav.getByRole('button', { name: 'Conversar com a Lola' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test('WhatsApp direto continua funcional quando API da Lola falha', async ({ page }) => {
  await page.route('**/api/lola/**', (route) => route.abort());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await dismissConsent(page);
  await stubWindowOpen(page);
  await page.locator('#topo').getByRole('button', { name: /Falar direto no WhatsApp/ }).click();
  expect(await page.evaluate(() => window.__openedUrl)).toContain('wa.me/5527999684359');
  await page.locator('#topo').getByRole('button', { name: /Entender antes com a Lola/ }).click();
  await expect(page.getByText(/atendimento inteligente está indisponível/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Falar direto no WhatsApp' }).last()).toBeVisible();
});

test('não apresenta violações críticas ou sérias de acessibilidade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await dismissConsent(page);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const severe = results.violations.filter((item) => ['critical', 'serious'].includes(item.impact));
  expect(severe).toEqual([]);
});
