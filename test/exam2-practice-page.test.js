import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const site=fileURLToPath(new URL('../site/',import.meta.url));
const path=resolve(site,'reviews/exam-2-practice.html');
const page=readFileSync(path,'utf8');

test('superseded public practice is retired rather than exposing old questions',()=>{
 assert.match(page,/ARCHIVED \/ SUPERSEDED/);
 assert.match(page,/earlier public practice set/i);
 assert.match(page,/November 27|revised exam expectations/i);
 assert.doesNotMatch(page,/<section class="question"|class="rubric-check"|class="solution"/);
 assert.doesNotMatch(page,/id="answer\d+"|id="route-edges"|id="mst-edges"/);
 assert.doesNotMatch(page,/const problems\s*=|2025 Midterm II, Problem/);
});
test('public archive contains no restricted links, embedded test data or third-party assets',()=>{
 for(const banned of [/drive\.google\.com/i,/umd\.instructure\.com/i,/github_pat/i,/ENEE_641_HW\d/i,/Midterm 2 December 3, 2025/i,/reviews\/midterm-2\/index\.html/i])
  assert.doesNotMatch(page,banned);
 assert.doesNotMatch(page,/<img[^>]+src=["']https?:/i);
});
test('archive preserves keyboard theme navigation and unique IDs',()=>{
 const ids=[...page.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(new Set(ids).size,ids.length,'Duplicate id');
 assert.ok(ids.includes('main')&&ids.includes('theme-toggle'));
 assert.match(page,/<a class="skip-link" href="#main">/);
 assert.match(page,/\.\.\/assets\/course\.js/);
 assert.match(page,/\.\.\/assets\/styles\.css/);
});
test('all archive link destinations and hash anchors exist',()=>{
 const links=[...page.matchAll(/href="([^"]+)"/g)].map(m=>m[1]).filter(x=>/\.html(?:#|$)/.test(x)&&!/^https?:/.test(x));
 assert.ok(links.length>=5,'Expected current scope and original lesson links');
 for(const href of links) {
  const [relative,anchor]=href.split('#'),dest=resolve(dirname(path),relative);
  assert.ok(dest.startsWith(site),'Link must stay within site: '+href);
  assert.ok(existsSync(dest),'Missing '+href);
  if(anchor){const s=readFileSync(dest,'utf8');assert.ok(s.includes('id="'+anchor+'"'),'Missing anchor '+href);}
 }
});
