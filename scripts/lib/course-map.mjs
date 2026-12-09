// The ENEE 641 course map, derived from content/course-plan.json (parts, topics, lesson pages and their order) and
// content/course-cards.json (card text keyed by topic id, and CLRS chapter-group names; no order of its own).
// A lesson topic is one lesson page; its cards are the index and study-guide entries for that page. In each part a
// card that names a CLRS chapter joins that chapter's group, which sits where its first card falls in plan order; a
// card without a chapter, and an outline topic, stand on their own. The shapes below are the ones the course
// generators have always used: parts with their topic rows, the lesson sequence and the reading path.
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {coursePlan,loadSources,outlineHref,pageOf} from './plan.mjs';
import {TOPICS} from '../../site/reviews/review-engine.js';
const ROOT=fileURLToPath(new URL('../../',import.meta.url));
const LESSON=/^visualizations\/([a-z0-9-]+\.html)$/;
const CARD=['id','title','description','href','kicker','button','chapter'];
export const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
/** HTML escape for plan text (plain text in the JSON). */
export const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const loadCards=(root=ROOT)=>JSON.parse(readFileSync(path.join(root,'content/course-cards.json'),'utf8'));

/** The textbook line for a topic, as plain text: "Textbook: <citation>, <section>." (empty without a textbook). */
export function textbookText(plan,t){
 if(!t.textbook)return '';
 const book=plan.textbooks.find(b=>b.id===t.textbook.id);
 return `Textbook: ${(book.short??book.citation).replace(/\.$/,'')}, ${t.textbook.section}.`;
}

/** Build the course map. Throws when the card file and the plan disagree in either direction. `families` are the
 *  review topics (review-engine TOPICS): a lesson topic's `review` names the family whose page it is. */
export function courseMap(plan=coursePlan,cards=loadCards(),sources=loadSources(),families=TOPICS){
 const fail=m=>{throw new Error('course-cards: '+m);};
 const registry=new Map(sources.sources.map(s=>[s.url,s]));
 const source=url=>{const s=registry.get(url);if(!s)fail(`source not registered: ${url}`);return {url,title:s.title,license:s.license};};
 const topics=plan.parts.flatMap(p=>p.topics),topicIds=new Set(topics.map(t=>t.id));
 const cardIds=new Set(),chaptersUsed=new Set(),PATH=[],SEQUENCE=[];
 const PARTS=plan.parts.map((p,k)=>{
  const units=[],groups=new Map();
  for(const t of p.topics){
   if(t.status==='outline'){
    if(cards.topics?.[t.id])fail(`cards for ${t.id}, which is an outline topic`);
    const row={id:t.id,title:escape(t.title),description:escape(t.summary),href:outlineHref(t.id),status:'outline',topic:t.id,part:p.id,
     textbook:escape(textbookText(plan,t)),sources:t.sources.map(source)};
    units.push({kind:'card',cards:[row]});
    PATH.push({href:row.href,title:row.title,topic:t.id,part:p.id,status:'outline'});
    continue;
   }
   if(t.pages.length!==1)fail(`lesson topic ${t.id} lists exactly one lesson page`);
   const pg=pageOf(t,t.pages[0]);if(!LESSON.test(pg.href))fail(`${t.id}: lesson pages live in visualizations/: ${pg.href}`);
   const entry={href:pg.href,page:LESSON.exec(pg.href)[1],title:escape(pg.title),topic:t.id,part:p.id};
   SEQUENCE.push(entry);PATH.push({...entry,status:'lesson'});
   const list=cards.topics?.[t.id]?.cards;if(!Array.isArray(list)||!list.length)fail(`lesson topic ${t.id} needs at least one card`);
   for(const c of list){
    for(const key of Object.keys(c))if(!CARD.includes(key))fail(`card ${c.id}: unknown key ${key}`);
    for(const key of ['id','title','description','href','kicker','button'])if(typeof c[key]!=='string'||!c[key])fail(`card ${c.id??'?'} in ${t.id}: ${key} is required`);
    if(cardIds.has(c.id))fail(`card id ${c.id} is repeated`);
    if(topicIds.has(c.id)&&c.id!==t.id&&topics.find(x=>x.id===c.id).status==='outline')fail(`card id ${c.id} is an outline topic id`);
    cardIds.add(c.id);
    if(c.href.split('#')[0]!==pg.href)fail(`card ${c.id} links ${c.href}, which is not the page of its topic ${t.id}`);
    const row={...c,status:'lesson',topic:t.id,part:p.id};
    if(c.chapter===undefined){units.push({kind:'card',cards:[row]});continue;}
    const name=cards.chapters?.[c.chapter];if(!name)fail(`card ${c.id}: no name for chapter ${c.chapter}`);
    chaptersUsed.add(String(c.chapter));
    if(!groups.has(c.chapter)){const g={kind:'chapter',number:c.chapter,title:name,cards:[]};groups.set(c.chapter,g);units.push(g);}
    groups.get(c.chapter).cards.push(row);
   }
  }
  return {id:p.id,name:escape(p.title),title:`Part ${ROMAN[k]}: ${escape(p.title)}`,units,topics:units.flatMap(u=>u.cards)};
 });
 const chapters=PARTS.flatMap(p=>p.units.filter(u=>u.kind==='chapter').map(u=>u.number));
 if(new Set(chapters).size!==chapters.length)fail('a chapter group is split across parts');
 for(const id of Object.keys(cards.topics??{}))if(!topicIds.has(id))fail(`cards for ${id}, which is not in the plan`);
 for(const n of Object.keys(cards.chapters??{}))if(!chaptersUsed.has(n))fail(`chapter ${n} has no card`);
 const pages=new Set(SEQUENCE.map(x=>x.href));
 for(const href of Object.keys(cards.examReviews??{}))if(!pages.has(href))fail(`exam review for ${href}, which no lesson topic lists`);
 for(const [old,to] of Object.entries(cards.redirects??{}))if(!pages.has(to)||pages.has(old))fail(`redirect ${old} → ${to}`);
 // Review families: each family's page is the page of exactly the one lesson topic that names it.
 for(const f of families){
  const owners=topics.filter(t=>t.review===f.id);
  if(owners.length!==1)fail(`review topic ${f.id} is named by ${owners.length} plan topics`);
  if(pageOf(owners[0],owners[0].pages[0]).href!==f.page)fail(`review topic ${f.id} has page ${f.page}, not the page of ${owners[0].id}`);
 }
 for(const t of topics)if(t.review&&!families.some(f=>f.id===t.review))fail(`${t.id}: unknown review topic ${t.review}`);
 const rows=PARTS.flatMap(p=>p.topics);
 /** Each review family attaches to the first card of the topic that names it. */
 const familyRow=new Map(families.map(f=>[f.id,rows.find(r=>r.topic===topics.find(t=>t.review===f.id).id)]));
 const LESSON_REVIEWS=Object.fromEntries(Object.entries(cards.examReviews??{}).map(([h,n])=>[LESSON.exec(h)[1],n]));
 const REDIRECTS=Object.fromEntries(Object.entries(cards.redirects??{}).map(([a,b])=>[LESSON.exec(a)[1],LESSON.exec(b)[1]]));
 return {plan,PARTS,SEQUENCE,PATH,LESSON_REVIEWS,REDIRECTS,familyRow};
}
export const COURSE=courseMap();
