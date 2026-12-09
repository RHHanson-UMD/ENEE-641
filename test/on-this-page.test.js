import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {walk,onPage,onPageProblems,sectionLinks} from '../scripts/navigation.mjs';
import {COURSE} from '../scripts/lib/course-map.mjs';
const {PARTS,SEQUENCE,LESSON_REVIEWS}=COURSE;

const root=fileURLToPath(new URL('../site/',import.meta.url));
const pages=walk(root).filter(f=>f.endsWith('.html')).map(f=>[path.relative(root,f).split(path.sep).join('/'),readFileSync(f,'utf8')]);
const read=name=>pages.find(([p])=>p===name)[1];
const AFTER_TOOLS='</nav><!-- /site-nav -->\n<!-- on-this-page --><div class="container">';

test('every on-this-page row sits in the header-aligned container after the study tools, with 2 to 10 links',()=>{
 let rows=0;
 for(const [name,html] of pages){
  assert.deepEqual(onPageProblems(html,name),[]);
  const navs=[...html.matchAll(/<nav class="on-this-page"[^>]*>([\s\S]*?)<\/nav>/g)];
  assert.ok(navs.length<=1,name);
  for(const m of navs){
   rows++;
   assert.ok(html.slice(0,m.index).endsWith(AFTER_TOOLS),name);
   assert.ok(html.indexOf('<main')>m.index,name+': row is outside main and any lesson column');
   const hrefs=[...m[1].matchAll(/href="([^"]+)"/g)].map(x=>x[1]);
   assert.ok(hrefs.length>=2&&hrefs.length<=10,name+': '+hrefs.length+' links');
   for(const h of hrefs){assert.ok(h.startsWith('#'),name+' '+h);assert.ok(html.includes(`id="${h.slice(1)}"`),name+' '+h);}
  }
 }
 assert.ok(rows>=25);
});

test('the index has no on-this-page row, and the generator never writes one there',()=>{
 assert.doesNotMatch(read('index.html'),/class="on-this-page"/);
 const page='<!-- site-nav --><nav class="study-tools container"></nav><!-- /site-nav -->\n<main id="main"><section id="a"><h2>A</h2></section><section id="b"><h2>B</h2></section></main>';
 assert.doesNotMatch(onPage(page,'index.html'),/on-this-page/);
 assert.match(onPage(page,'other.html'),/on-this-page/);
});

test('row rule: own links if 2+, else top-level sections by h2, else h2 ids; never h3; fewer than 2 gives no row',()=>{
 const head='<!-- site-nav --><nav class="study-tools container"></nav><!-- /site-nav -->\n';
 const page=(row,main)=>head+`<main id="main" class="lab">${row}${main}</main>`;
 const linksOf=html=>[...(html.match(/<nav class="on-this-page"[^>]*>([\s\S]*?)<\/nav>/)?.[1]??'').matchAll(/href="([^"]+)">([^<]*)</g)].map(m=>m[1]+'='+m[2]);
 // Own in-page links (2+) are kept as they are, and moved out of the lesson column.
 const own=onPage(page('<nav class="on-this-page" aria-label="On this page"><a href="#x">X</a><a href="#y">Y</a></nav>','<section id="x"><h2>X long</h2></section><section id="y"><h2>Y long</h2></section><section id="z"><h2>Z</h2></section>'),'p.html');
 assert.deepEqual(linksOf(own),['#x=X','#y=Y']);
 assert.ok(own.includes(AFTER_TOOLS));assert.equal(onPage(own,'p.html'),own);
 // One own link (or a link to another page): top-level sections with their exact h2 text; nested sections and h3 ignored.
 const fallback=onPage(page('<nav class="on-this-page" aria-label="On this page"><a href="../reviews/exam-1.html">Exam 1</a></nav>','<section id="a"><h2>Alpha &amp; <em>beta</em></h2><section id="a1"><h2>Inner</h2></section><h3 id="a2">Deep</h3></section><section id="b"><h3>Only h3</h3></section><section id="c"><h2>Gamma — Chapter 3</h2></section>'),'p.html');
 assert.deepEqual(linksOf(fallback).map(l=>l.replace(/<[^>]*>/g,'')),['#a=Alpha &amp; beta','#c=Gamma — Chapter 3']);
 assert.equal(onPage(fallback,'p.html'),fallback);
 // A wrapper section without its own h2 is looked through.
 assert.deepEqual(sectionLinks('<section id="wrap"><p>x</p><section id="p1"><h2>One</h2></section><section id="p2"><h2>Two</h2></section></section>').map(l=>l.href),['#p1','#p2']);
 // No section ids: h2 ids, never h3.
 assert.deepEqual(sectionLinks('<h2 id="u">U</h2><h3 id="v">V</h3><h2 id="w">W</h2>').map(l=>l.href),['#u','#w']);
 // Fewer than 2: no row at all.
 const none=onPage(page('<nav class="on-this-page" aria-label="On this page"><a href="#a">A</a></nav>','<section id="a"><h2>A</h2></section><section id="b"><h3>B</h3></section>'),'p.html');
 assert.doesNotMatch(none,/on-this-page/);assert.equal(onPage(none,'p.html'),none);
});

test('index subject-map cards link to the part headings, in plan order',()=>{
 const index=read('index.html');
 const strip=index.match(/<div class="topics">([\s\S]*?)<\/div>/)[1];
 const cards=[...strip.matchAll(/<a class="topic" href="#([^"]+)"><span>[IVX]+<\/span>([^<]+)<\/a>/g)];
 assert.equal(cards.length,8);
 assert.equal(cards.length,COURSE.plan.parts.length);
 assert.doesNotMatch(strip,/<div class="topic"/);
 assert.deepEqual(cards.map(c=>c[1]),PARTS.map(g=>g.id));
 cards.forEach((c,i)=>{
  assert.equal(c[2],PARTS[i].title.replace(/^Part [IVX]+: /,''));
  assert.equal(c[2],PARTS[i].name);
  assert.ok(index.includes(`<h3 class="part-heading" id="${c[1]}">`),c[1]);
 });
});

test('the configured lessons end with one "Review: Exam N" link, first in the sequence bar',()=>{
 const pagesWithReview=Object.keys(LESSON_REVIEWS);
 assert.equal(pagesWithReview.length,11);
 for(const {page} of SEQUENCE){
  const html=read('visualizations/'+page),bar=html.match(/<nav class="lesson-sequence"[^>]*>([\s\S]*?)<\/nav>/)[1];
  const n=LESSON_REVIEWS[page];
  if(!n){assert.doesNotMatch(bar,/lesson-review/,page);continue;}
  assert.ok(bar.startsWith(`<span class="lesson-review">Review: <a href="../reviews/exam-${n}.html">Exam ${n}</a></span>`),page);
  assert.equal(bar.split('lesson-review').length,2,page);
  assert.ok(existsSync(path.join(root,'reviews',`exam-${n}.html`)));
 }
});

test('styles: muted row with accent hover, print rule, linked cards and part-heading scroll margin',()=>{
 const css=readFileSync(path.join(root,'assets/styles.css'),'utf8');
 assert.match(css,/\.on-this-page\{[^}]*color:var\(--muted\)[^}]*border-bottom:1px solid var\(--line\)/);
 assert.match(css,/\.on-this-page a:hover,\.on-this-page a:focus-visible\{color:var\(--mint\)\}/);
 assert.match(css,/@media print\{[^{]*\.on-this-page[^{]*\{display:none!important\}/);
 assert.match(css,/a\.topic\{color:inherit;text-decoration:none/);
 assert.match(css,/a\.topic:hover,a\.topic:focus-visible\{border-color:var\(--mint\)/);
 assert.match(css,/\.part-heading\{scroll-margin-top:\d+px\}/);
 assert.match(css,/\.lesson-sequence \.lesson-review\{flex-basis:100%\}/);
});
