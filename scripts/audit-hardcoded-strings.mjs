#!/usr/bin/env node
/**
 * Flags user-facing string literals that bypass i18n: JSX text nodes and
 * string-valued UI props (label/title/subtitle/message/placeholder/
 * accessibilityLabel/accessibilityHint), plus Alert.alert literals.
 * Dev-only screens are skipped. Exit code 1 if anything is found.
 *
 *   node scripts/audit-hardcoded-strings.mjs
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('../src', import.meta.url).pathname;
const BRAND = new Set(['Flip', 'Focus', 'Flip2Focus', 'Pro', '2']);
const SKIP = [/[\\/]dev[\\/]/, /dev-tools\.tsx$/, /motion-debug\.tsx$/, /\.test\.tsx?$/, /[\\/]i18n[\\/]/];
const PROPS = 'label|title|subtitle|message|placeholder|accessibilityLabel|accessibilityHint|actionLabel|detail|eyebrow|hint';

const patterns = [
  { name: 'jsx-text', re: />\s*([A-Za-z][^<>{}=;]*[A-Za-z.!?…])\s*</g, min: 3 },
  { name: 'string-prop', re: new RegExp(`\\b(?:${PROPS})="([^"{}]*[A-Za-z]{3,}[^"{}]*)"`, 'g'), min: 3 },
  { name: 'alert', re: /Alert\.alert\(\s*(['"`][^'"`]*[A-Za-z]{3,}[^'"`]*['"`])/g, min: 3 },
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(name) ? [p] : [];
  });
}

let found = 0;
for (const file of walk(ROOT)) {
  if (SKIP.some((re) => re.test(file))) continue;
  const text = readFileSync(file, 'utf8');
  for (const { name, re } of patterns) {
    for (const m of text.matchAll(re)) {
      const lit = m[1].trim();
      if (BRAND.has(lit)) continue;
      const lineText = text.slice(text.lastIndexOf('\n', m.index) + 1, text.indexOf('\n', m.index));
      const before = text.slice(0, m.index).split('\n').slice(-12).join('\n');
      if (/__DEV__|DEV —|Dev only/.test(lineText) || /__DEV__ \?/.test(before)) continue; // dev-only UI stays English
      // Ignore code-ish matches (generics, comparisons, arrow bodies).
      if (/^(=>|&&|\|\||\?|:)/.test(lit) || /[=(){}[\]]/.test(lit.replace(/'[^']*'/g, ''))) continue;
      const line = text.slice(0, m.index).split('\n').length;
      console.log(`${relative(ROOT, file)}:${line} [${name}] ${lit}`);
      found++;
    }
  }
}
console.log(found ? `\n${found} possible hardcoded string(s).` : 'No hardcoded user-facing strings found.');
process.exit(found ? 1 : 0);
