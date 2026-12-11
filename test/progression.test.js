// The course runs in material-progression order. content/course-plan.json is the single source of that order (with
// card text from content/course-cards.json); scripts/build-sequence.mjs writes it into the pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync,readdirSync} from 'node:fs';
import {COURSE} from '../scripts/lib/course-map.mjs';
import {REVIEWS,applyIndex,applyNav,applyTopics,renderTopics} from '../scripts/build-sequence.mjs';
import {TOPICS} from '../site/reviews/review-engine.js';

const {PARTS,SEQUENCE,PATH,REDIRECTS}=COURSE;
const read=f=>readFileSync(new URL('../site/'+f,import.meta.url),'utf8');
const index=read('index.html');
const main=index.slice(index.indexOf('<main'));
const chaptersOf=p=>p.units.filter(u=>u.kind==='chapter').map(u=>u.number);
/** The cards a part shows before its first chapter group (lead) and after its last one (trailing), as site paths. */
const lead=p=>{const i=p.units.findIndex(u=>u.kind==='chapter');return p.units.slice(0,i<0?p.units.length:i).flatMap(u=>u.cards.map(c=>c.href));};
const trailing=p=>{const i=p.units.findLastIndex(u=>u.kind==='chapter');return i<0?[]:p.units.slice(i+1).flatMap(u=>u.cards.map(c=>c.href));};

test('redirect stubs point at sequence pages and only redirect',()=>{
 assert.deepEqual(REDIRECTS,{'gpu-slide-figures.html':'gpu-tpu-figures.html'});
 for(const [old,to] of Object.entries(REDIRECTS)){
  assert.ok(SEQUENCE.some(x=>x.page===to),to);
  const html=read('visualizations/'+old);
  assert.match(html,new RegExp(`<meta http-equiv="refresh" content="0; url=\\./${to.replace('.','\\.')}">`));
  assert.match(html,new RegExp(`<a href="\\./${to.replace('.','\\.')}">`));
  assert.ok(!html.includes('lesson-sequence'),old);
 }
});

test('plan: every lesson page appears exactly once, and every part is named by topic',()=>{
 const pages=readdirSync(new URL('../site/visualizations/',import.meta.url)).filter(f=>f.endsWith('.html')&&!(f in REDIRECTS)).sort();
 assert.deepEqual(SEQUENCE.map(x=>x.page).sort(),pages);
 assert.equal(new Set(SEQUENCE.map(x=>x.page)).size,SEQUENCE.length);
 for(const p of PARTS)assert.match(p.title,/^Part [IVX]+: [A-Z]/,p.id);
 const chapters=PARTS.flatMap(chaptersOf);
 assert.equal(new Set(chapters).size,chapters.length);
 assert.deepEqual(PARTS.map(p=>p.id),['part-foundations','part-sorting','part-data-structures','part-design','part-graphs','part-hardness','part-parallel','part-further']);
});

test('index: part headings and chapter groups follow the plan',()=>{
 const found=[...main.matchAll(/<h3 class="part-heading" id="([\w-]+)">([^<]*)<\/h3>|<details class="chapter-group" id="chapter-(\d+)">/g)]
  .map(m=>m[1]?'part:'+m[1]+':'+m[2]:'ch:'+m[3]);
 const want=[...PARTS.flatMap(p=>['part:'+p.id+':'+p.title,...chaptersOf(p).map(c=>'ch:'+c)]),'part:'+REVIEWS.id+':'+REVIEWS.title];
 assert.deepEqual(found,want);
});

test('index: lesson cards run in teaching order within each chapter group',()=>{
 const order=SEQUENCE.map(x=>x.page);
 for(const [,ch,body] of main.matchAll(/<details class="chapter-group" id="chapter-(\d+)">([\s\S]*?)<\/details>/g)){
  const idx=[...body.matchAll(/href="\.\/visualizations\/([\w-]+\.html)[^"]*"/g)].map(m=>order.indexOf(m[1]));
  assert.ok(idx.every(i=>i>=0),'chapter '+ch);
  for(let i=1;i<idx.length;i++)assert.ok(idx[i-1]<=idx[i],`chapter ${ch}: ${order[idx[i-1]]} before ${order[idx[i]]}`);
 }
});

test('index: lead cards of a part come right after its heading, before its chapter groups',()=>{
 for(const p of PARTS.filter(p=>lead(p).length&&chaptersOf(p).length)){
  const head=main.indexOf(`<h3 class="part-heading" id="${p.id}">`);assert.ok(head>=0,p.id);
  let at=main.indexOf('</h3>',head)+5;
  for(const c of lead(p)){const m=main.slice(at).match(/^\s*<div class="demo-card[^"]*">[\s\S]*?href="\.\/([\w/-]+\.html)"[^>]*>[^<]*<\/a><\/div>/);assert.equal(m?.[1],c,p.id+': '+c);at+=m[0].length;}
  assert.match(main.slice(at),new RegExp(`^\\s*<details class="chapter-group" id="chapter-${chaptersOf(p)[0]}">`),p.id);
 }
 assert.deepEqual(lead(PARTS.find(p=>p.id==='part-foundations')),['visualizations/logic.html','visualizations/sets-relations-functions.html']);
 assert.equal(SEQUENCE[0].page,'logic.html','the logic lesson opens the sequence');
 assert.equal(PATH[0].href,'visualizations/logic.html','the logic lesson opens the reading path');
});

test('index: Part VII cards, then the further topics, then the reviews, in order',()=>{
 const pos=s=>{const i=main.indexOf(s);assert.ok(i>=0,s);return i;};
 const parallel=PARTS.find(p=>p.id==='part-parallel'),further=PARTS.find(p=>p.id==='part-further');
 assert.deepEqual(chaptersOf(parallel),[]);assert.deepEqual(chaptersOf(further),[]);
 const cards=p=>p.units.flatMap(u=>u.cards.map(c=>`href="./${c.href}"`));
 assert.deepEqual(cards(parallel),['tiled-matmul','gpu-tpu-figures','systolic-array','parallel-algorithms','parallel-prefix'].map(x=>`href="./visualizations/${x}.html"`));
 const seq=[`id="${parallel.id}"`,...cards(parallel),`id="${further.id}"`,...cards(further),`id="${REVIEWS.id}"`,'href="./reviews/exam-1.html"','href="./reviews/exam-2.html"','href="./review.html"'];
 for(let i=1;i<seq.length;i++)assert.ok(pos(seq[i-1])<pos(seq[i]),seq[i-1]+' before '+seq[i]);
 assert.ok(main.lastIndexOf('</details>')<pos(`id="${parallel.id}"`));
});

test('index: every lesson page and every outline page on the reading path is linked from the course index',()=>{
 for(const {page} of SEQUENCE)assert.ok(main.includes(`href="./visualizations/${page}`),page);
 for(const {href,status} of PATH)if(status==='outline')assert.ok(main.includes(`<a class="demo-btn" href="./${href}">Open outline &rarr;</a>`),href);
});

test('index: Part I cards follow its chapter groups and precede Part II',()=>{
 const part=PARTS.find(p=>p.id==='part-foundations'),at=s=>main.indexOf(s);
 assert.deepEqual(trailing(part),['visualizations/summations.html','visualizations/probability.html']);
 const cards=trailing(part).map(c=>at(`href="./${c}"`));
 assert.ok(at(`id="chapter-${chaptersOf(part).at(-1)}"`)<cards[0]&&cards[0]<cards[1]&&cards[1]<at('id="part-sorting"'));
 const f=SEQUENCE.findIndex(x=>x.page==='foundations.html');
 assert.deepEqual(SEQUENCE.slice(f+1,f+3).map(x=>x.page),['summations.html','probability.html']);
});

test('lesson and outline pages: "Builds on" and "Next" link the neighbouring pages of the reading path',()=>{
 const target=(from,href)=>path.posix.normalize(path.posix.join(path.posix.dirname(from),href));
 PATH.forEach(({href},i)=>{
  const html=read(href);
  const nav=html.match(/<nav class="lesson-sequence" aria-label="Lesson sequence">([\s\S]*?)<\/nav>/);
  assert.ok(nav,href);assert.equal(html.split('class="lesson-sequence"').length,2,href+' has one sequence nav');
  const prev=nav[1].match(/Builds on: <a href="(\.{1,2}\/[\w/-]+\.html)" rel="prev">([^<]+)<\/a>/);
  const next=nav[1].match(/Next: <a href="(\.{1,2}\/[\w/-]+\.html)" rel="next">([^<]+)<\/a>/);
  if(i===0)assert.equal(prev,null,href);else{assert.equal(target(href,prev?.[1]),PATH[i-1].href,href);assert.equal(prev[2],PATH[i-1].title,href);}
  if(i===PATH.length-1)assert.equal(next,null,href);else{assert.equal(target(href,next?.[1]),PATH[i+1].href,href);assert.equal(next[2],PATH[i+1].title,href);}
  assert.ok(html.indexOf('lesson-sequence')<html.indexOf('</main>'),href+': nav inside main');
 });
 // Between lesson pages the bar keeps its same-folder links.
 SEQUENCE.forEach(({href},i)=>{const j=PATH.findIndex(x=>x.href===href);if(j>0&&PATH[j-1].status==='lesson')assert.ok(read(href).includes(`Builds on: <a href="./${PATH[j-1].page}" rel="prev">`),href);});
});

test('generated content is up to date (run node scripts/build-sequence.mjs)',()=>{
 assert.equal(applyTopics(applyIndex(index)),index,'index.html');
 assert.ok(index.includes(renderTopics()),'the subject-map strip names the parts');
 assert.equal((renderTopics().match(/class="topic"/g)??[]).length,PARTS.length);
 for(const {href} of PATH){const h=read(href);assert.equal(applyNav(h,href),h,href);}
});

test('review topics and the Midterm II explorer list follow the progression',()=>{
 assert.deepEqual(TOPICS.map(t=>t.id),['logic','relations','foundations','summations','probability','sorting','hashing','trees','augmented','dp','greedy','mst','amortized','graphs','paths','np','approx','parallel','prefix']);
 const e2=read('reviews/exam-2.html'),order=SEQUENCE.map(x=>x.page);
 const links=[...e2.matchAll(/<a href="\.\.\/visualizations\/([\w-]+\.html)">/g)].map(m=>m[1]);
 assert.ok(links.length>=6);
 for(let i=1;i<links.length;i++)assert.ok(order.indexOf(links[i-1])<order.indexOf(links[i]),links[i-1]+' before '+links[i]);
});
