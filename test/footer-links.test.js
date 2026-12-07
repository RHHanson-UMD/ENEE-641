// Every page has one footer; it links to the portal's rights-review and takedown process exactly once, with the same wording,
// and References links resolve to the local Resources page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../site/', import.meta.url));
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const RIGHTS = '<a href="https://github.com/RHHanson-UMD/RHHanson-UMD.github.io/blob/main/docs/RIGHTS.md" rel="noopener noreferrer">Rights &amp; takedown</a>';
const pages = walk(site).filter(f => f.endsWith('.html'));

test('every page has exactly one footer, after its main content', () => {
  assert.ok(pages.length > 20, 'expected to scan the site tree');
  for (const page of pages) {
    const html = readFileSync(page, 'utf8');
    assert.equal((html.match(/<footer>/g) ?? []).length, 1, `${page}: one footer`);
    assert.ok(html.indexOf('</main>') < html.indexOf('<footer>'), `${page}: footer follows main`);
  }
});

test('every page with a footer has the rights link exactly once, inside its footer links', () => {
  let footers = 0;
  for (const page of pages) {
    const html = readFileSync(page, 'utf8'), footer = html.match(/<footer>[\s\S]*?<\/footer>/g) ?? [];
    if (!footer.length) continue;
    footers++;
    assert.equal(footer.length, 1, page);
    assert.equal(html.split('RIGHTS.md').length - 1, 1, `${page}: one rights link on the page`);
    const links = footer[0].match(/<div class="footer-links">([\s\S]*?)<\/div>/);
    assert.ok(links && links[1].includes(RIGHTS), `${page}: rights link inside footer-links, same wording`);
  }
  assert.ok(footers >= 2, 'footers found');
});

test('References links go to the local course resources page', () => {
  for (const page of pages) {
    const html = readFileSync(page, 'utf8');
    assert.ok(!html.includes('https://rhhanson-umd.github.io/#resources'), page);
    for (const [, href] of html.matchAll(/<a href="([^"]+)"[^>]*>References<\/a>/g)) assert.equal(new URL(href, 'https://example.test/'+page.slice(site.length)).pathname, '/resources.html', page);
  }
});
