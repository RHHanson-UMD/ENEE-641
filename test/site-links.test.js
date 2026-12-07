// Local links: the real site has no broken links, and planted defects in a throwaway fixture site each fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLinks } from '../scripts/check-links.mjs';

const page = body => `<!doctype html><html lang="en"><head><title>Fixture</title></head><body>${body}</body></html>`;
function fixture(files) {
  const root = mkdtempSync(join(tmpdir(), 'links-'));
  mkdirSync(join(root, 'visualizations'));
  const base = { 'index.html': page('<h1 id="top">Home</h1><a href="visualizations/a.html#intro">A</a><a href="visualizations/">folder</a><a href="https://example.org/">external</a>'),
    'visualizations/index.html': page('<p>folder</p>'),
    'visualizations/a.html': page('<h1 id="intro">A</h1><a href="../index.html#top">home</a><script src="a.js"></script>'),
    'visualizations/a.js': 'export {};\n' };
  for (const [name, body] of Object.entries({ ...base, ...files })) writeFileSync(join(root, name), body);
  return root;
}

test('every local link in site/ resolves', () => {
  assert.deepEqual(checkLinks(fileURLToPath(new URL('../site', import.meta.url))), []);
});

test('representative valid routes pass: relative pages, folders, anchors, scripts and external links', () => {
  assert.deepEqual(checkLinks(fixture({})), []);
});

test('a planted broken link fails', () => {
  assert.deepEqual(checkLinks(fixture({ 'visualizations/b.html': page('<a href="missing.html">gone</a>') })),
    ['visualizations/b.html: href="missing.html" points to a missing file']);
});

test('a root-relative link, which breaks under the Pages base path, fails', () => {
  assert.deepEqual(checkLinks(fixture({ 'visualizations/b.html': page('<a href="/visualizations/a.html">wrong base</a>') })),
    ['visualizations/b.html: href="/visualizations/a.html" is root-relative and breaks under the Pages base path']);
});

test('a missing script, a link out of the site and a dead anchor each fail', () => {
  assert.deepEqual(checkLinks(fixture({ 'visualizations/b.html': page('<script src="gone.js"></script><a href="../../other/x.html">out</a><a href="a.html#nowhere">anchor</a>') })), [
    'visualizations/b.html: src="gone.js" points to a missing file',
    'visualizations/b.html: href="../../other/x.html" leaves the site',
    'visualizations/b.html: href="a.html#nowhere" names no id "nowhere" on visualizations/a.html',
  ]);
});
