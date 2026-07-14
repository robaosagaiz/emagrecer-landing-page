import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = path.dirname(fileURLToPath(import.meta.url));
const motionRoot = path.resolve(here, '..');
const landingRoot = path.resolve(motionRoot, '../..');
const source = process.env.HAWTHORNE_SOURCE || '/Users/lolaclawdbot/lola/hawthorne-app-lr077';
const worktree = process.env.HAWTHORNE_CAPTURE_WORKTREE || '/tmp/hawthorne-motion-capture';
const expectedSha = '5709f8fbb79b01f57f91a9351eb3c45320dd52b9';
const port = Number(process.env.HAWTHORNE_CAPTURE_PORT || 4399);
const screensDir = path.join(motionRoot, 'public/screens');
const views = ['today', 'progress', 'plan', 'linha-reta'];

function git(args, cwd = source, options = {}) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8', ...options });
  if (result.status !== 0) throw new Error(result.stderr || `git ${args.join(' ')} failed`);
  return result.stdout.trim();
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

async function waitForServer(url, timeoutMs = 30_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Vite capture server did not start at ${url}`);
}

const beforeSourceStatus = git(['status', '--porcelain=v1']);
const actualSha = git(['rev-parse', 'HEAD']);
if (actualSha !== expectedSha) throw new Error(`Hawthorne source SHA mismatch: ${actualSha}`);

try {
  try { git(['worktree', 'remove', '--force', worktree]); } catch {}
  await rm(worktree, { recursive: true, force: true });
  git(['worktree', 'add', '--detach', worktree, expectedSha]);
  await symlink(path.join(source, 'node_modules'), path.join(worktree, 'node_modules'));
  await copyFile(path.join(motionRoot, 'capture-harness/main.tsx'), path.join(worktree, 'src/main.tsx'));
  await copyFile(path.join(motionRoot, 'capture-harness/AuthContext.tsx'), path.join(worktree, 'src/context/AuthContext.tsx'));
  await copyFile(path.join(motionRoot, 'capture-harness/index.css'), path.join(worktree, 'src/index.css'));

  const vite = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: worktree,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, BROWSER: 'none' },
  });
  let viteOutput = '';
  vite.stdout.on('data', (chunk) => { viteOutput += chunk.toString(); });
  vite.stderr.on('data', (chunk) => { viteOutput += chunk.toString(); });

  try {
    const origin = `http://127.0.0.1:${port}`;
    await waitForServer(origin);
    await mkdir(screensDir, { recursive: true });
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'pt-BR' });
    const page = await context.newPage();
    const externalRequests = [];
    const runtimeErrors = [];
    page.on('console', (message) => { if (message.type() === 'error') runtimeErrors.push(message.text()); });
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      externalRequests.push(url.href);
      return route.abort('blockedbyclient');
    });

    const captures = [];
    for (const view of views) {
      runtimeErrors.length = 0;
      await page.goto(`${origin}/?view=${view}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(350);
      const text = await page.locator('body').innerText();
      if (!text.includes('PACIENTE DEMONSTRATIVO · DADOS SINTÉTICOS')) throw new Error(`${view}: synthetic watermark missing`);
      if (view === 'progress' && !text.includes('Evolução do Peso')) throw new Error('progress: real chart missing');
      if (view === 'plan' && !text.includes('Meu Plano Alimentar')) throw new Error('plan: real meal plan missing');
      if (view === 'linha-reta' && (!text.includes('Pontuação glicêmica') || !text.includes('Glicose ao longo do dia'))) {
        throw new Error('linha-reta: score or glucose curve missing');
      }
      if (runtimeErrors.length) throw new Error(`${view}: runtime errors: ${runtimeErrors.join(' | ')}`);
      const pngOutput = path.join(screensDir, `${view}.png`);
      const output = path.join(screensDir, `${view}.webp`);
      await page.screenshot({ path: pngOutput, type: 'png', fullPage: true });
      const conversion = spawnSync('cwebp', [
        '-quiet', '-q', '92', '-m', '6', '-mt', pngOutput, '-o', output,
      ], { encoding: 'utf8' });
      if (conversion.status !== 0) throw new Error(`${view}: WebP conversion failed: ${conversion.stderr}`);
      await rm(pngOutput, { force: true });
      const bytes = await readFile(output);
      const dimensions = await page.evaluate(() => ({ cssWidth: document.documentElement.scrollWidth, cssHeight: document.documentElement.scrollHeight }));
      captures.push({
        id: view,
        file: `screens/${view}.webp`,
        sha256: sha256(bytes),
        bytes: bytes.length,
        css_dimensions: dimensions,
      });
    }
    await browser.close();
    if (externalRequests.length) throw new Error(`External requests attempted: ${externalRequests.join(', ')}`);

    await writeFile(path.join(motionRoot, 'out/capture-report.json'), `${JSON.stringify({
      source_sha: expectedSha,
      viewport: { width: 390, height: 844, device_scale_factor: 2 },
      synthetic_data_only: true,
      production_network_requests: 0,
      components: [
        'src/components/Dashboard/TodayView.tsx',
        'src/components/Dashboard/BottomNav.tsx',
        'src/components/Dashboard/ProgressView.tsx',
        'src/components/Dashboard/MealPlanView.tsx',
        'src/components/Dashboard/LinhaRetaView.tsx',
        'src/components/Dashboard/LinhaRetaGlucoseChart.tsx'
      ],
      captures,
    }, null, 2)}\n`);
  } finally {
    vite.kill('SIGTERM');
    await new Promise((resolve) => setTimeout(resolve, 250));
    if (vite.exitCode === null) vite.kill('SIGKILL');
    if (!viteOutput.includes('Local:')) console.warn(viteOutput);
  }
} finally {
  try { git(['worktree', 'remove', '--force', worktree]); } catch {}
  await rm(worktree, { recursive: true, force: true });
}

const afterSourceStatus = git(['status', '--porcelain=v1']);
if (afterSourceStatus !== beforeSourceStatus) throw new Error('Canonical Hawthorne source worktree changed during capture');
console.log(`Captured ${views.length} real Hawthorne views with synthetic fixtures and zero production network requests.`);
