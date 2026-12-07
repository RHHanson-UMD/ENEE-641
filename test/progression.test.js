// The course runs in material-progression order. site/visualizations/course-sequence.js
// is the single source of that order; scripts/build-sequence.mjs writes it into the pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {PARTS,REVIEWS,SEQUENCE,REDIRECTS} from '../site/visualizations/course-sequence.js';
import {applyIndex,applyNav,applyTopics,renderTopics} from '../scripts/build-sequence.mjs';
import {TOPICS} from '../site/reviews/review-engine.js';

const read=f=>readFileSync(new URL('../site/'+f,import.meta.url),'utf8');
const index=read('index.html');
const main=index.slice(index.indexOf('<main'));

test('redirect stubs point at sequence pages and only redirect',()=>{
 for(const [old,to] of Object.entries(REDIRECTS)){
  assert.ok(SEQUENCE.some(x=>x.page===to),to);
  const html=read('visualizations/'+old);
  assert.match(html,new RegExp(`<meta http-equiv="refresh" content="0; url=\\./${to.replace('.','\\.')}">`));
  assert.match(html,new RegExp(`<a href="\\./${to.replace('.','\\.')}">`));
  assert.ok(!html.includes('lesson-sequence'),old);
 }
});

test('sequence file: every lesson page appears exactly once, and every part is named by topic',()=>{
 const pages=readdirSync(new URL('../site/visualizations/',import.meta.url)).filter(f=>f.endsWith('.html')&&!(f in REDIRECTS)).sort();
 assert.deepEqual(SEQUENCE.map(x=>x.page).sort(),pages);
 assert.equal(new Set(SEQUENCE.map(x=>x.page)).size,SEQUENCE.length);
 for(const p of PARTS)assert.match(p.title,/^Part [IVX]+: [A-Z]/,p.id);
 const chapters=PARTS.flatMap(p=>p.chapters??[]);
 assert.equal(new Set(chapters).size,chapters.length);
});

test('index: part headings and chapter groups follow the sequence file',()=>{
 const found=[...main.matchAll(/<h3 class="part-heading" id="([\w-]+)">([^<]*)<\/h3>|<details class="chapter-group" id="chapter-(\d+)">/g)]
  .map(m=>m[1]?'part:'+m[1]+':'+m[2]:'ch:'+m[3]);
 const want=[...PARTS.flatMap(p=>['part:'+p.id+':'+p.title,...(p.chapters??[]).map(c=>'ch:'+c)]),'part:'+REVIEWS.id+':'+REVIEWS.title];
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
 for(const p of PARTS.filter(p=>p.lead?.length)){
  const head=main.indexOf(`<h3 class="part-heading" id="${p.id}">`);assert.ok(head>=0,p.id);
  let at=main.indexOf('</h3>',head)+5;
  for(const c of p.lead){const m=main.slice(at).match(/^\s*<div class="demo-card">[\s\S]*?href="\.\/visualizations\/([\w-]+\.html)"[^>]*>[^<]*<\/a><\/div>/);assert.equal(m?.[1],c,p.id+': '+c);at+=m[0].length;}
  if(p.chapters?.length)assert.match(main.slice(at),new RegExp(`^\\s*<details class="chapter-group" id="chapter-${p.chapters[0]}">`),p.id);
 }
 assert.deepEqual(PARTS.find(p=>p.id==='part-foundations').lead,['logic.html']);
 assert.equal(SEQUENCE[0].page,'logic.html','the logic lesson opens the sequence');
});

test('index: Part VII cards, then the reviews, in order',()=>{
 const pos=s=>{const i=main.indexOf(s);assert.ok(i>=0,s);return i;};
 const parallel=PARTS.find(p=>p.id==='part-parallel');
 const seq=[`id="${parallel.id}"`,...parallel.cards.map(c=>`href="./visualizations/${c}"`),`id="${REVIEWS.id}"`,'href="./reviews/exam-1.html"','href="./reviews/exam-2.html"','href="./review.html"'];
 for(let i=1;i<seq.length;i++)assert.ok(pos(seq[i-1])<pos(seq[i]),seq[i-1]+' before '+seq[i]);
 assert.ok(main.lastIndexOf('</details>')<pos(`id="${parallel.id}"`));
});

test('index: every lesson page in the sequence is linked from the course index',()=>{
 for(const {page} of SEQUENCE)assert.ok(main.includes(`href="./visualizations/${page}`),page);
});

test('index: Part I cards follow its chapter groups and precede Part II',()=>{
 const part=PARTS.find(p=>p.id==='part-foundations'),at=s=>main.indexOf(s);
 assert.deepEqual(part.cards,['summations.html','probability.html']);
 const cards=part.cards.map(c=>at(`href="./visualizations/${c}"`));
 assert.ok(at(`id="chapter-${part.chapters.at(-1)}"`)<cards[0]&&cards[0]<cards[1]&&cards[1]<at('id="part-sorting"'));
 const f=SEQUENCE.findIndex(x=>x.page==='foundations.html');
 assert.deepEqual(SEQUENCE.slice(f+1,f+3).map(x=>x.page),['summations.html','probability.html']);
});

test('lesson pages: "Builds on" and "Next" link the neighbouring pages of the sequence',()=>{
 SEQUENCE.forEach(({page},i)=>{
  const html=read('visualizations/'+page);
  const nav=html.match(/<nav class="lesson-sequence" aria-label="Lesson sequence">([\s\S]*?)<\/nav>/);
  assert.ok(nav,page);assert.equal(html.split('class="lesson-sequence"').length,2,page+' has one sequence nav');
  const prev=nav[1].match(/Builds on: <a href="\.\/([\w-]+\.html)" rel="prev">([^<]+)<\/a>/);
  const next=nav[1].match(/Next: <a href="\.\/([\w-]+\.html)" rel="next">([^<]+)<\/a>/);
  if(i===0)assert.equal(prev,null,page);else assert.equal(prev?.[1],SEQUENCE[i-1].page,page);
  if(i===SEQUENCE.length-1)assert.equal(next,null,page);else assert.equal(next?.[1],SEQUENCE[i+1].page,page);
  assert.ok(html.indexOf('lesson-sequence')<html.indexOf('</main>'),page+': nav inside main');
 });
});

test('generated content is up to date (run node scripts/build-sequence.mjs)',()=>{
 assert.equal(applyTopics(applyIndex(index)),index,'index.html');
 assert.ok(index.includes(renderTopics()),'the subject-map strip names the parts');
 assert.equal((renderTopics().match(/class="topic"/g)??[]).length,PARTS.length);
 for(const {page} of SEQUENCE){const h=read('visualizations/'+page);assert.equal(applyNav(h,page),h,page);}
});

test('review topics and the Midterm II explorer list follow the progression',()=>{
 assert.deepEqual(TOPICS.map(t=>t.id),['logic','foundations','summations','probability','sorting','hashing','trees','augmented','dp','greedy','mst','amortized','graphs','paths','np','approx','parallel','prefix']);
 const e2=read('reviews/exam-2.html'),order=SEQUENCE.map(x=>x.page);
 const links=[...e2.matchAll(/<a href="\.\.\/visualizations\/([\w-]+\.html)">/g)].map(m=>m[1]);
 assert.ok(links.length>=6);
 for(let i=1;i<links.length;i++)assert.ok(order.indexOf(links[i-1])<order.indexOf(links[i]),links[i-1]+' before '+links[i]);
});
