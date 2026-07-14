import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function ensureImagesLoaded(page) {
  const images = page.locator('img');
  const count = await images.count();
  for (let index = 0; index < count; index += 1) {
    await images.nth(index).scrollIntoViewIfNeeded();
  }
  await expect.poll(() => page.evaluate(
    () => [...document.images].every((image) => image.complete && image.naturalWidth > 0),
  )).toBe(true);
}

test('desktop preserva atribuição e conclui o roteiro da Lola', async ({ page }) => {
  const consoleErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await page.setViewportSize({ width: 1440, height: 950 });
  await page.goto('/?utm_source=qa&utm_campaign=redesign&gclid=test-gclid&fbclid=test-fbclid', { waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('heading', { name: 'Emagrecer não deveria custar a sua saúde.' })).toBeVisible();
  await page.getByRole('button', { name: 'Aceitar medição' }).click();

  const attribution = await page.evaluate(() => ({
    first: JSON.parse(localStorage.getItem('chamon_attribution_first_v1')),
    last: JSON.parse(localStorage.getItem('chamon_attribution_last_v1')),
  }));
  expect(attribution.first.utm_campaign).toBe('redesign');
  expect(attribution.last.gclid).toBe('test-gclid');
  expect(attribution.last.fbclid).toBe('test-fbclid');

  await page.getByRole('button', { name: /Conversar com a Lola/ }).first().click();
  await expect(page.getByRole('dialog', { name: 'Lola' })).toBeVisible();
  await expect(page.getByText(/investimento de R\$ 500/)).toHaveCount(0);
  await page.getByRole('button', { name: /Quero emagrecer com mais saúde/ }).click();

  const messageBox = page.getByRole('textbox', { name: 'Sua mensagem' });
  await messageBox.fill('Quero voltar a ter energia para acompanhar meus filhos.');
  await messageBox.press('Enter');
  await page.getByRole('button', { name: /Sim, pode me explicar/ }).click();
  await expect(page.getByText(/Consulta Integrada Chamon dura cerca de 2 horas/)).toBeVisible();
  await page.getByRole('button', { name: /Sim, faz sentido/ }).click();
  await expect(page.getByText(/investimento de R\$ 500/)).toBeVisible();

  await page.getByRole('textbox', { name: 'Nome' }).fill('Teste Qualidade');
  await page.getByRole('textbox', { name: 'WhatsApp' }).fill('(27) 99999-9999');
  await page.getByRole('textbox', { name: /E-mail/ }).fill('qa@example.com');
  await page.getByRole('checkbox', { name: /Autorizo a equipe Chamon/ }).check();
  await page.getByRole('button', { name: 'Organizar atendimento' }).click();

  await expect(page.getByText(/Seu atendimento é LP-/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Continuar no WhatsApp/ })).toBeVisible();

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('chamon_lola_conversations_v1') || '[]'));
  expect(stored).toHaveLength(1);
  expect(stored[0].source_category).toBe('site_lola');
  expect(stored[0].contact_key).toBe('phone:5527999999999');
  expect(stored[0].attribution.last_touch.utm_campaign).toBe('redesign');

  const dataLayer = await page.evaluate(() => JSON.stringify(
    window.dataLayer
      .filter((item) => item && Object.getPrototypeOf(item) === Object.prototype)
      .map((item) => Object.fromEntries(
        Object.entries(item).filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value)),
      )),
  ));
  expect(dataLayer).not.toContain('qa@example.com');
  expect(dataLayer).not.toContain('Teste Qualidade');
  expect(dataLayer).not.toContain('5527999999999');

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  expect(consoleErrors).toEqual([]);

  await page.getByRole('button', { name: 'Fechar conversa' }).click();
  await page.goto('/?auditoria=1', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Abrir auditoria local' }).click();
  await expect(page.getByRole('heading', { name: 'Conversas da Lola' })).toBeVisible();
  await expect(page.getByText('Teste Qualidade')).toBeVisible();
  await page.getByRole('button', { name: 'Fechar auditoria' }).click();

  await ensureImagesLoaded(page);
  await page.screenshot({ path: 'test-results/redesign-desktop.png', fullPage: true });
});

test('mobile mantém leitura, menu e chat sem overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Somente necessários' }).click();

  await expect(page.getByRole('heading', { name: 'Emagrecer não deveria custar a sua saúde.' })).toBeVisible();
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  await expect(page.getByRole('navigation', { name: 'Navegação mobile' })).toBeVisible();
  await page.getByRole('button', { name: 'Conversar com a Lola' }).last().click();
  await expect(page.getByRole('dialog', { name: 'Lola' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navegação mobile' })).toHaveCount(0);

  const dialogSize = await page.getByRole('dialog', { name: 'Lola' }).evaluate((element) => ({
    width: element.offsetWidth,
    height: element.offsetHeight,
  }));
  expect(dialogSize.width).toBe(390);
  expect(dialogSize.height).toBe(844);

  await page.getByRole('button', { name: 'Fechar conversa' }).click();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);

  await ensureImagesLoaded(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'test-results/redesign-mobile-hero.png', fullPage: false });
  await page.locator('#equipe').scrollIntoViewIfNeeded();
  await page.locator('#equipe').screenshot({ path: 'test-results/redesign-mobile-team.png' });
});

test('não apresenta violações críticas ou sérias de acessibilidade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Somente necessários' }).click();

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();
  const severe = results.violations.filter((violation) => (
    violation.impact === 'critical' || violation.impact === 'serious'
  ));

  expect(severe).toEqual([]);
});
