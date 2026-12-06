// At narrow widths the header must not push the theme button off-screen: the nav shrinks and scrolls
// inside itself while the brand and the theme button keep their size. Pages share this header markup and
// assets/styles.css, and none overrides the header rules, so a static check of the stylesheet covers them all.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../site/', import.meta.url));
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const css = readFileSync(join(site, 'assets/styles.css'), 'utf8');
const narrow = css.match(/@media\(max-width:700px\)\{([\s\S]*?)\}\s*(?:@media|$)/)?.[1] ?? '';
const rule = sel => (narrow.match(new RegExp(`(?:^|\\})${sel.replace(/[.]/g, '\\.')}\\{([^}]*)\\}`))?.[1] ?? '');

test('narrow header: the nav shrinks and scrolls; brand and theme button keep their size', () => {
  assert.ok(narrow, 'max-width:700px block found');
  const nav = rule('.site-nav');
  assert.match(nav, /min-width:0/); assert.match(nav, /overflow-x:auto/);
  assert.match(rule('.site-nav a'), /white-space:nowrap/);
  assert.match(rule('.nav-actions'), /flex-shrink:0/);
  assert.match(rule('.brand'), /flex-shrink:0/);
});

test('no page overrides the shared header rules', () => {
  for (const page of walk(site).filter(f => /\.(html|css)$/.test(f) && !f.endsWith('styles.css'))) {
    const text = readFileSync(page, 'utf8');
    for (const sel of ['.site-nav{', '.nav-row{', '.nav-actions{', '.brand{', '.theme-button{']) assert.ok(!text.includes(sel), `${page} overrides ${sel}`);
  }
});
