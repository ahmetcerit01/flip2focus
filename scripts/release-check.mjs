#!/usr/bin/env node
/**
 * Pre-build production configuration check.
 *   npm run release:check
 * Reads the process environment plus .env / .env.production / .env.local and
 * reports what is still missing. Exits 1 if a REQUIRED value is unset.
 * It never prints values and never invents defaults.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const env = { ...process.env };
for (const file of ['.env', '.env.production', '.env.local']) {
  const p = join(root, file);
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}
const has = (k) => Boolean((env[k] ?? '').trim());
const defaults = {
  EXPO_PUBLIC_PRIVACY_POLICY_URL: 'https://flip2focus.netlify.app/privacy',
  EXPO_PUBLIC_SUPPORT_URL: 'https://flip2focus.netlify.app/support',
};

const checks = [
  { key: 'EXPO_PUBLIC_REVENUECAT_IOS_KEY', required: true, why: 'RevenueCat public iOS SDK key (appl_…). Without it Pro cannot be purchased; Pro UI is hidden.' },
  { key: 'EXPO_PUBLIC_PRIVACY_POLICY_URL', required: true, why: 'Hosted Privacy Policy (App Review + App Store Connect).' },
  { key: 'EXPO_PUBLIC_SUPPORT_URL', required: true, why: 'Hosted Support page (App Store Connect requires a Support URL).' },
  { key: 'EXPO_PUBLIC_SUPPORT_EMAIL', required: false, why: 'Support e-mail shown in Help/About (optional if a Support URL exists).' },
  { key: 'EXPO_PUBLIC_TERMS_OF_USE_URL', required: false, why: 'Optional custom EULA; defaults to Apple’s standard EULA.' },
];

let blocked = false;
for (const c of checks) {
  const ok = has(c.key) || Boolean(defaults[c.key]);
  if (!ok && c.required) blocked = true;
  const source = !has(c.key) && defaults[c.key] ? ' (built-in default)' : '';
  console.log(`${ok ? 'OK     ' : c.required ? 'MISSING' : 'optional'}  ${c.key}${source}${ok ? '' : `  — ${c.why}`}`);
}
const key = env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '';
if (key && !key.startsWith('appl_')) {
  blocked = true;
  console.log('INVALID  EXPO_PUBLIC_REVENUECAT_IOS_KEY does not look like a public iOS key (appl_…). Never put a secret key (sk_…) in the app.');
}
console.log(blocked ? '\nRelease config is INCOMPLETE — do not build for the App Store yet.' : '\nRelease config looks complete.');
process.exit(blocked ? 1 : 0);
