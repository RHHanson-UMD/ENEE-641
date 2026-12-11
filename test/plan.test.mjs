// content/course-plan.json: schema, wording, outline pages and the generator, from the course template's plan tests,
// adapted to this course's page formats (lesson pages under visualizations/ with card text from
// content/course-cards.json, the course header and Builds on / Next bar, the generated study pages).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {GENERATED_MARKER,loadPlan,loadSources,outlineHref,planTopics,validatePlan} from '../scripts/lib/plan.mjs';
import {COURSE,escape,textbookText} from '../scripts/lib/course-map.mjs';
import {buildSequence,readSite} from '../scripts/build-sequence.mjs';
import {TOPICS} from '../site/reviews/review-engine.js';
import {outlineWording} from './lib/no-dates.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const plan=loadPlan(root),sources=loadSources(root),files=readSite(path.join(root,'site'));
const SOURCE=sources.sources.find(s=>s.url.startsWith('https://')).url;
const strings=value=>typeof value==='string'?[value]:Array.isArray(value)?value.flatMap(strings):value&&typeof value==='object'?Object.values(value).flatMap(strings):[];
const isRedirect=text=>/http-equiv="refresh"/i.test(text);
const rel=(from,to)=>{const r=path.posix.relative(path.posix.dirname(from),to);return r.startsWith('.')?r:'./'+r;};

test('the committed plan passes the schema with existing lesson pages and registered sources',()=>{
 validatePlan(plan,{files,sources});
 const pages=planTopics(plan).filter(t=>t.status==='lesson').flatMap(t=>t.pages.map(p=>typeof p==='string'?p:p.href));
 assert.equal(new Set(pages).size,pages.length,'each lesson page belongs to exactly one topic');
 for(const t of planTopics(plan))assert.ok(t.sources.length>=1,t.id+' links an open source');
});

test('schema rejects unsafe, duplicate, empty, unknown and unregistered entries',()=>{
 // Part V holds both lesson topics and outline topics.
 const base=()=>structuredClone(plan),part=p=>p.parts.find(x=>x.topics.some(t=>t.status==='outline')&&x.topics.some(t=>t.status==='lesson')),topics=p=>part(p).topics,
  outline=p=>topics(p).find(t=>t.status==='outline'),lesson=p=>topics(p).find(t=>t.status==='lesson');
 assert.ok(part(plan),'a part with lesson and outline topics');
 const cases={
  'unsafe topic id':p=>{topics(p)[0].id='Bad Id';},
  'duplicate topic id':p=>{topics(p)[1].id=topics(p)[0].id;},
  'duplicate part id':p=>{p.parts.push(structuredClone(p.parts[0]));for(const t of p.parts.at(-1).topics)t.id+='-copy';},
  'no parts':p=>{p.parts=[];},
  'empty part':p=>{p.parts.push({id:'empty',title:'Empty',topics:[]});},
  'unknown status':p=>{topics(p)[0].status='draft';},
  'missing summary':p=>{delete topics(p)[0].summary;},
  'unknown key':p=>{topics(p)[0].week='3';},
  'no sources':p=>{topics(p)[0].sources=[];},
  'unregistered source':p=>{topics(p)[0].sources=['https://open.example/unregistered'];},
  'unknown textbook':p=>{topics(p)[0].textbook={id:'missing',section:'1.2'};},
  'textbook without section':p=>{topics(p)[0].textbook={id:'clrs',section:''};},
  'missing lesson page':p=>{lesson(p).pages=['missing.html'];},
  'lesson without pages':p=>{lesson(p).pages=[];},
  'page in two topics':p=>{topics(p)[1].pages=[...topics(p)[0].pages];},
  'lesson page in the outline folder':p=>{lesson(p).pages=['topics/x.html'];},
  'outline with pages':p=>{outline(p).pages=[...lesson(p).pages];},
  'outline with review':p=>{outline(p).review='paths';},
  'outline with mastery':p=>{outline(p).mastery='x';},
  'unsafe mastery id':p=>{lesson(p).mastery='Bad id';},
 };
 for(const [name,change] of Object.entries(cases)){const p=base();change(p);assert.throws(()=>validatePlan(p,{files,sources}),/course-plan/,name);}
 const ok=base();lesson(ok).textbook={id:'clrs',section:'Ch. 23'};lesson(ok).mastery='kruskal-amp-prim';
 assert.doesNotThrow(()=>validatePlan(ok,{files,sources}));
});

test('plan text and every outline page have no dates, numbering or schedule wording',()=>{
 for(const value of strings(plan))assert.deepEqual(outlineWording(`<p>${escape(value)}</p>`),[],value);
 const outlines=[...files].filter(([name,text])=>name.startsWith('topics/')&&name.endsWith('.html')&&!isRedirect(text));
 assert.equal(outlines.length,4);
 for(const [name,text] of outlines){assert.ok(text.includes(GENERATED_MARKER),name);assert.deepEqual(outlineWording(text),[],name);}
 for(const name of ['index.html','study-guide.html','reference.html'])assert.doesNotMatch(files.get(name),/\bComing\b|Lesson coming/,name);
 for(const phrase of ['Planned','Coming soon','Not yet covered','Pending','Upcoming','TBD','To be added','Week 3','next week','later in the semester','the syllabus','Lecture 3','Sep 3'])
  for(const source of [`<p>${phrase}</p>`,`<title>${phrase}</title>`,`<a aria-label="${phrase}">x</a>`])assert.ok(outlineWording(source).length,source);
 assert.deepEqual(outlineWording('<p>Outline</p><p>Lesson</p><p>Author, Title (2009), section 3.1.</p>'),[]);
});

test('the outline topics sit where they belong in the plan, citing the course textbook',()=>{
 const ids=p=>plan.parts.find(x=>x.id===p).topics.map(t=>t.id);
 const after=(p,a,b)=>{const t=ids(p);assert.equal(t[t.indexOf(a)+1],b,`${b} right after ${a}`);};
 after('part-foundations','logic','sets-relations-functions');
 after('part-graphs','floyd-warshall','network-flow');after('part-graphs','network-flow','linear-programming');
 assert.equal(plan.parts.at(-1).id,'part-further');assert.equal(plan.parts.at(-1).title,'Further topics');
 assert.deepEqual(ids('part-further'),['string-matching','computational-geometry']);
 const outlines=planTopics(plan).filter(t=>t.status==='outline');
 assert.deepEqual(outlines.map(t=>t.id),['network-flow','linear-programming','string-matching','computational-geometry']);
 assert.deepEqual(plan.textbooks,[{id:'clrs',citation:'T. H. Cormen, C. E. Leiserson, R. L. Rivest and C. Stein, Introduction to Algorithms, 3rd ed., MIT Press, 2009.'}]);
 assert.ok(files.get('resources.html').includes('T. H. Cormen, C. E. Leiserson, R. L. Rivest and C. Stein, <em>Introduction to Algorithms</em>, 3rd ed., MIT Press, 2009.'),'the citation is the one on the Resources page');
 for(const t of outlines)assert.equal(t.textbook.id,'clrs',t.id);
});

test('sets, relations and functions is a lesson; its outline URL redirects to the lesson page',()=>{
 const t=planTopics(plan).find(x=>x.id==='sets-relations-functions');
 assert.equal(t.status,'lesson');assert.deepEqual(t.pages,['visualizations/sets-relations-functions.html']);assert.equal(t.review,'relations');
 assert.ok(t.sources.includes('https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/'));
 const stub=files.get(outlineHref(t.id));
 assert.ok(stub.includes(GENERATED_MARKER));assert.ok(isRedirect(stub));
 assert.match(stub,/<meta http-equiv="refresh" content="0; url=\.\.\/visualizations\/sets-relations-functions\.html">/);
 assert.doesNotMatch(files.get('index.html'),/href="\.\/topics\/sets-relations-functions\.html"/);
 assert.match(files.get('mastery.html'),/<fieldset id="sets-relations-functions"><legend>Sets, relations and functions<\/legend>/);
 assert.match(files.get('reference.html'),/<article class="reference-topic" id="sets-relations-functions"><h3>Sets, relations and functions<\/h3><span id="ref-relations" hidden><\/span>/);
});

test('outline pages carry the label, summary, textbook, sources with licences, shared chrome and plan-order neighbours',()=>{
 const P=COURSE.PATH;let count=0;
 for(const t of planTopics(plan)){
  if(t.status!=='outline')continue;count++;
  const name=outlineHref(t.id),text=files.get(name);assert.ok(text,t.id);
  assert.match(text,/<div class="topic-status">Outline<\/div><h1>/);assert.ok(text.includes(`<h1>${escape(t.title)}</h1>`));assert.ok(text.includes(`<p>${escape(t.summary)}</p>`));
  assert.ok(text.includes(`<title>${escape(t.title)} | ENEE 641 Learning Lab</title>`));
  for(const url of t.sources){const s=sources.sources.find(x=>x.url===url);assert.ok(text.includes(`href="${escape(url)}" rel="noopener noreferrer">${escape(s.title)}</a> · Licence: ${escape(s.license)}`),url);}
  assert.ok(text.includes(`<p class="source-citation">${escape(textbookText(plan,t))}</p>`),t.id);
  assert.match(text,/<nav class="on-this-page" aria-label="On this page"><a href="#summary">Summary<\/a><a href="#sources">Sources<\/a><\/nav>/);
  assert.match(text,/<nav class="study-tools container"/);assert.match(text,/Rights &amp; takedown/);
  const i=P.findIndex(x=>x.href===name);assert.ok(i>0,name);
  const bar=text.match(/<nav class="lesson-sequence"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.ok(bar.includes(`Builds on: <a href="${rel(name,P[i-1].href)}" rel="prev">${P[i-1].title}</a>`),name);
  if(i+1<P.length)assert.ok(bar.includes(`Next: <a href="${rel(name,P[i+1].href)}" rel="next">${P[i+1].title}</a>`),name);else assert.doesNotMatch(bar,/Next:/);
  assert.doesNotMatch(bar,/lesson-review/);
  // The index, study guide and reference sheet show the topic, labelled only "Outline".
  assert.ok(files.get('index.html').includes(`<div class="demo-card demo-outline"><div><div class="demo-kicker">Outline</div><h3>${escape(t.title)}</h3>`),t.id);
  assert.ok(files.get('study-guide.html').includes(`<li data-study-topic="${t.id}" data-outline><h3>${escape(t.title)}</h3><a href="${name}">Outline</a>`),t.id);
  assert.ok(files.get('reference.html').includes(`<article class="reference-topic reference-outline" id="${t.id}" data-outline><h3>${escape(t.title)}</h3><p>Outline: ${escape(t.summary)}</p>`),t.id);
  assert.doesNotMatch(files.get('mastery.html'),new RegExp(`id="${t.id}"`),t.id);
 }
 assert.equal(count,4,'exactly four outline topics');
});

test('lesson topics carry the review ids of their pages; review, mastery and storage ids are unchanged',()=>{
 for(const f of TOPICS){const owners=planTopics(plan).filter(t=>t.review===f.id);assert.equal(owners.length,1,f.id);assert.deepEqual(owners[0].pages,[f.page],f.id);}
 assert.equal(planTopics(plan).filter(t=>t.review).length,TOPICS.length);
 for(const t of planTopics(plan))assert.ok(!('mastery' in t),'mastery anchors stay on the cards');
 for(const f of TOPICS)assert.ok(files.get('reference.html').includes(`<span id="ref-${f.id}" hidden></span>`),f.id);
});

/** A scratch copy of the site and content, with the plan replaced by change(plan) and the cards by changeCards(cards). */
function scratch(change,changeCards){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'enee641-plan-'));
 fs.cpSync(path.join(root,'site'),path.join(dir,'site'),{recursive:true});fs.cpSync(path.join(root,'content'),path.join(dir,'content'),{recursive:true});
 const p=structuredClone(plan);change?.(p);fs.writeFileSync(path.join(dir,'content/course-plan.json'),JSON.stringify(p,null,2));
 const cardsFile=path.join(dir,'content/course-cards.json'),c=JSON.parse(fs.readFileSync(cardsFile,'utf8'));changeCards?.(c);fs.writeFileSync(cardsFile,JSON.stringify(c,null,2));
 return dir;
}
const read=(dir,name)=>fs.readFileSync(path.join(dir,'site',name),'utf8');
const exists=(dir,name)=>fs.existsSync(path.join(dir,'site',name));

test('generator creates outline pages, flips a reached topic to a redirect stub and removes only marked pages',()=>{
 const last=COURSE.PATH.at(-1);
 const dir=scratch(p=>{p.parts.push({id:'later-ideas',title:'Later ideas',topics:[{id:'independent-events',title:'Independent events',summary:'Two events are independent when knowing one occurred leaves the chance of the other unchanged.',textbook:{id:'clrs',section:'App. C.2'},sources:[SOURCE],status:'outline'}]});});
 try{
  const notes='<!-- site-nav -->\n<!-- /site-nav --><main><h1>Notes</h1><p>Hand-written notes.</p></main>';fs.writeFileSync(path.join(dir,'site/topics/notes.html'),notes);
  fs.writeFileSync(path.join(dir,'site/topics/retired.html'),'<p>Old</p>'+GENERATED_MARKER);
  assert.throws(()=>buildSequence(dir,{check:true}),/stale: .*topics\/independent-events.html/);
  buildSequence(dir);
  const page=read(dir,'topics/independent-events.html');
  assert.ok(page.includes(GENERATED_MARKER));assert.match(page,/<h1>Independent events<\/h1>/);
  assert.match(page,/<p class="source-citation">Textbook: T\. H\. Cormen, C\. E\. Leiserson, R\. L\. Rivest and C\. Stein, Introduction to Algorithms, 3rd ed\., MIT Press, 2009, App\. C\.2\.<\/p>/);
  assert.ok(page.includes(`Builds on: <a href="./${path.posix.basename(last.href)}" rel="prev">${last.title}</a>`));assert.doesNotMatch(page,/Next:/);
  const index=read(dir,'index.html');
  assert.match(index,/<h3 class="part-heading" id="later-ideas">Part IX: Later ideas<\/h3>\n<div class="demo-card demo-outline"><div><div class="demo-kicker">Outline<\/div><h3>Independent events<\/h3>/);
  assert.match(index,/<a class="topic" href="#later-ideas"><span>IX<\/span>Later ideas<\/a>/);
  assert.ok(read(dir,last.href).includes('Next: <a href="./independent-events.html" rel="next">Independent events</a>'));
  assert.match(read(dir,'study-guide.html'),/<section id="later-ideas"><h2>Part IX: Later ideas<\/h2><ul><li data-study-topic="independent-events" data-outline>/);
  assert.match(read(dir,'reference.html'),/<section id="later-ideas"><h2>Part IX: Later ideas<\/h2><article class="reference-topic reference-outline" id="independent-events" data-outline>/);
  assert.doesNotMatch(read(dir,'mastery.html'),/later-ideas|independent-events/);
  assert.ok(read(dir,'resources.html').includes('href="topics/independent-events.html"'));
  assert.ok(JSON.parse(read(dir,'search-index.json')).entries.some(e=>e.url==='topics/independent-events.html'&&e.area==='Part IX: Later ideas'));
  const kept=read(dir,'topics/notes.html');assert.ok(kept.endsWith('<main><h1>Notes</h1><p>Hand-written notes.</p></main>')&&!kept.includes(GENERATED_MARKER),'unmarked pages keep their content; only the shared header is refreshed');
  assert.equal(exists(dir,'topics/retired.html'),false,'marked pages for topics no longer planned are removed');
  assert.doesNotThrow(()=>buildSequence(dir,{check:true}));

  // The class reaches the topic: it becomes a lesson and its outline page becomes a redirect stub.
  const lesson=read(dir,'visualizations/bst.html').replace(/<main[\s\S]*<\/main>/,'<main class="lab-shell container" id="main"><h1>Independent events</h1><p>Original lesson.</p></main>').replace(/\n?<!-- on-this-page -->[\s\S]*?<!-- \/on-this-page -->/,'');
  fs.writeFileSync(path.join(dir,'site/visualizations/independence.html'),lesson);
  const p=JSON.parse(fs.readFileSync(path.join(dir,'content/course-plan.json'),'utf8'));
  Object.assign(p.parts.at(-1).topics[0],{status:'lesson',pages:[{href:'visualizations/independence.html',title:'Independent events'}]});
  fs.writeFileSync(path.join(dir,'content/course-plan.json'),JSON.stringify(p,null,2));
  const c=JSON.parse(fs.readFileSync(path.join(dir,'content/course-cards.json'),'utf8'));
  c.topics['independent-events']={cards:[{id:'independent-events',title:'Independent events',description:'Original lesson.',href:'visualizations/independence.html',kicker:'APPENDIX C / INDEPENDENCE',button:'Open lesson &rarr;'}]};
  fs.writeFileSync(path.join(dir,'content/course-cards.json'),JSON.stringify(c,null,2));
  assert.throws(()=>buildSequence(dir,{check:true}),/stale/);
  buildSequence(dir);
  const stub=read(dir,'topics/independent-events.html');
  assert.ok(stub.includes(GENERATED_MARKER));assert.match(stub,/<meta http-equiv="refresh" content="0; url=\.\.\/visualizations\/independence.html">/);
  assert.match(stub,/<link rel="canonical" href="\.\.\/visualizations\/independence.html">/);assert.match(stub,/<a href="\.\.\/visualizations\/independence.html">Independent events<\/a>/);
  assert.match(stub,/<!-- site-nav --><header class="site-header">/);assert.doesNotMatch(stub,/lesson-sequence/);
  assert.match(read(dir,'index.html'),/<div class="demo-card"><div><div class="demo-kicker">APPENDIX C \/ INDEPENDENCE<\/div><h3>Independent events<\/h3><p>Original lesson.<\/p><\/div><a class="demo-btn" href="\.\/visualizations\/independence.html">/);
  assert.ok(read(dir,'visualizations/independence.html').includes(`Builds on: <a href="${rel('visualizations/independence.html',last.href)}" rel="prev">${last.title}</a>`));
  assert.match(read(dir,'mastery.html'),/<section id="later-ideas"><h2>Part IX: Later ideas<\/h2><fieldset id="independent-events">/);
  assert.ok(!JSON.parse(read(dir,'search-index.json')).entries.some(e=>e.url==='topics/independent-events.html'),'redirect stubs stay out of search');
  assert.doesNotThrow(()=>buildSequence(dir,{check:true}));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('generator refuses to overwrite an unmarked page or drop reference-sheet content',()=>{
 const outline=planTopics(plan).find(t=>t.status==='outline');
 const dir=scratch();
 try{
  const target=path.join(dir,'site',outlineHref(outline.id));fs.writeFileSync(target,'<p>Hand-written.</p>');
  assert.throws(()=>buildSequence(dir),/without the generated-file marker/);assert.equal(fs.readFileSync(target,'utf8'),'<p>Hand-written.</p>');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
 const extra=scratch();
 try{
  const ref=path.join(extra,'site/reference.html'),original=fs.readFileSync(ref,'utf8');
  const entry=`<article class="reference-topic reference-outline" id="${outline.id}" data-outline>`;assert.ok(original.includes(entry));
  fs.writeFileSync(ref,original.replace(entry,'<p>Loose note.</p>'+entry));
  assert.throws(()=>buildSequence(extra),/would be lost/);
  fs.writeFileSync(ref,original.replace(entry,'<article class="reference-topic" id="hand-written"><h3>Hand-written</h3></article>'+entry));
  assert.throws(()=>buildSequence(extra),/hand-written maps to no plan topic/);
  fs.writeFileSync(ref,original);assert.doesNotThrow(()=>buildSequence(extra,{check:true}));
 }finally{fs.rmSync(extra,{recursive:true,force:true});}
});

test('every existing reference-sheet entry maps to a plan topic',()=>{
 const entries=[...files.get('reference.html').matchAll(/<article class="reference-topic[^"]*" id="([^"]+)"/g)].map(m=>m[1]);
 const rows=new Map(COURSE.PARTS.flatMap(p=>p.topics.map(r=>[r.id,r.topic])));
 assert.equal(entries.length,50,'46 lesson-card entries and 4 outline entries');
 assert.equal(entries.filter(id=>rows.get(id)!==id||planTopics(plan).find(t=>t.id===id)?.status!=='outline').length,46);
 for(const id of entries)assert.ok(planTopics(plan).some(t=>t.id===rows.get(id)),id);
});

test('the card file and the plan agree both ways; order comes only from the plan',()=>{
 const cards=JSON.parse(fs.readFileSync(path.join(root,'content/course-cards.json'),'utf8'));
 const lessons=planTopics(plan).filter(t=>t.status==='lesson').map(t=>t.id);
 assert.deepEqual(Object.keys(cards.topics).sort(),[...lessons].sort());
 for(const [change,pattern] of [[c=>{delete c.topics[lessons[0]];},/needs at least one card/],[c=>{c.topics.gone=c.topics[lessons[0]];},/not in the plan/],
  [c=>{c.topics['network-flow']=c.topics[lessons[0]];},/outline topic/],[c=>{c.topics.logic.cards[0].href='visualizations/bst.html';},/not the page of its topic/],
  [c=>{c.chapters['99']='Unused';},/chapter 99 has no card/],[c=>{c.examReviews['visualizations/gone.html']=1;},/no lesson topic lists/]]){
  const dir=scratch(null,change);
  try{assert.throws(()=>buildSequence(dir,{check:true}),pattern);}finally{fs.rmSync(dir,{recursive:true,force:true});}
 }
 assert.doesNotMatch(fs.readFileSync(path.join(root,'site/visualizations/course-sequence.js'),'utf8'),/PARTS|SEQUENCE|TOPIC_GROUPS|LESSON_REVIEWS|lead:/,'course-sequence.js keeps only courseNavigation');
});
