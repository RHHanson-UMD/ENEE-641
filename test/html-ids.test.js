// Every page's id attributes are unique, so getElementById and #fragment links reach the intended element.
// Hidden anchor aliases (class="anchor-alias") count too: an alias must not reuse a live id.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../site/', import.meta.url));
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const pages = walk(site).filter(f => f.endsWith('.html'));

test('every page has unique id attributes', () => {
  assert.ok(pages.length > 20, 'expected to scan the site tree');
  for (const page of pages) {
    const html = readFileSync(page, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
    const ids = [...html.matchAll(/<[a-zA-Z][^>]*?\sid="([^"]+)"/g)].map(m => m[1]);
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.deepEqual(dup, [], `${page}: duplicate id ${dup.join(', ')}`);
  }
});

test('same-page fragment links point at an existing id', () => {
  for (const page of pages) {
    const html = readFileSync(page, 'utf8');
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
    for (const [, frag] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(frag), `${page}: #${frag}`);
  }
});
