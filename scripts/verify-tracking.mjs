import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const source = readFileSync(resolve(root, 'index.html'), 'utf8');
const built = readFileSync(resolve(root, 'dist/index.html'), 'utf8');
const analytics = readFileSync(resolve(root, 'src/lib/analytics.js'), 'utf8');
const attribution = readFileSync(resolve(root, 'src/lib/attribution.js'), 'utf8');

const assertions = [
  ['GTM presente no HTML de origem', source.includes('GTM-NVGHB8ZQ')],
  ['GA4 presente no HTML de origem', source.includes('G-YWRKDJGBGX')],
  ['Google Ads presente no HTML de origem', source.includes('AW-17473187329')],
  ['GTM presente no build', built.includes('GTM-NVGHB8ZQ')],
  ['GA4 presente no build', built.includes('G-YWRKDJGBGX')],
  ['Google Ads presente no build', built.includes('AW-17473187329')],
  ['Fallback noscript do GTM presente', built.includes('googletagmanager.com/ns.html?id=GTM-NVGHB8ZQ')],
  ['Consent Mode v2 presente', source.includes("gtag('consent', 'default'")],
  ['UTM preservada', attribution.includes("'utm_campaign'")],
  ['GCLID preservado', attribution.includes("'gclid'")],
  ['FBCLID preservado', attribution.includes("'fbclid'")],
  ['PII bloqueada no analytics', ['name', 'email', 'phone', 'transcript'].every((key) => analytics.includes(`'${key}'`))],
];

const failed = assertions.filter(([, result]) => !result);
assertions.forEach(([label, result]) => console.log(`${result ? '✓' : '✗'} ${label}`));

if (failed.length) {
  console.error(`\n${failed.length} verificação(ões) falharam.`);
  process.exit(1);
}

console.log('\nTracking preservado e contrato de privacidade verificado.');

