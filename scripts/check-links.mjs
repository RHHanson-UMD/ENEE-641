// Local link check over a site directory, using Node built-ins only: every relative href/src must resolve inside
// the site to an existing file, and every #anchor must name an id on its target page. Root-relative links
// ("/x.html") are rejected because GitHub Pages serves the course under a base path, where they would break.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative, sep, isAbsolute } from 'node:path';

const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const rel = (root, f) => relative(root, f).split(sep).join('/');
/** True when target is not inside root, judged by path segments rather than string prefix. */
export const outside = (root, target) => { const r = relative(root, target); return r === '..' || r.startsWith(`..${sep}`) || isAbsolute(r); };
/** Markup with <script> and <style> bodies and comments removed, so their text is not read as attributes. */
const markup = html => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b([^>]*)>[\s\S]*?<\/\1>/gi, '<$1$2></$1>');
const idsOf = html => [...markup(html).matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);

/** Problems with local links in every page under root; an empty list means every link resolves. */
export function checkLinks(root) {
  const problems = [], idCache = new Map();
  const idsAt = f => { if (!idCache.has(f)) idCache.set(f, new Set(idsOf(readFileSync(f, 'utf8')))); return idCache.get(f); };
  for (const page of walk(root).filter(f => f.endsWith('.html')).sort()) {
    for (const [, attr, raw] of markup(readFileSync(page, 'utf8')).matchAll(/\s(href|src)="([^"]*)"/g)) {
      const url = raw.replace(/&amp;/g, '&');
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) continue; // external: https:, mailto:, data:, protocol-relative
      const [beforeHash, anchor] = url.split('#'), path = decodeURIComponent(beforeHash.split('?')[0]);
      if (path.startsWith('/')) { problems.push(`${rel(root, page)}: ${attr}="${raw}" is root-relative and breaks under the Pages base path`); continue; }
      let target = path ? resolve(dirname(page), path) : page;
      if (outside(root, target)) { problems.push(`${rel(root, page)}: ${attr}="${raw}" leaves the site`); continue; }
      if (existsSync(target) && statSync(target).isDirectory()) target = join(target, 'index.html');
      if (!existsSync(target)) { problems.push(`${rel(root, page)}: ${attr}="${raw}" points to a missing file`); continue; }
      if (anchor && target.endsWith('.html') && !idsAt(target).has(decodeURIComponent(anchor))) problems.push(`${rel(root, page)}: ${attr}="${raw}" names no id "${anchor}" on ${rel(root, target)}`);
    }
  }
  return problems;
}
