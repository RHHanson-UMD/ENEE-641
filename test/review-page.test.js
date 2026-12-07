import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {STORAGE_KEY,parseTicks,serializeTicks,formatAnswer,pickNext,REFERENCE_FACTS,ANSWER_FORMAT,init} from '../site/reviews/review-page.js';
import {ITEMS,TOPICS,MASTERY} from '../site/reviews/review-engine.js';

const html=readFileSync(new URL('../site/review.html',import.meta.url),'utf8');

test('mastery storage: the agreed key, round trip and malformed input',()=>{
 assert.equal(STORAGE_KEY,'ENEE-641-mastery-v1');
 assert.deepEqual([...parseTicks(serializeTicks(new Set(['b','a'])))],['a','b']);
 for(const bad of [null,'','{','5','{"a":1}','[1,null]'])assert.equal(parseTicks(bad).size,0,String(bad));
 assert.deepEqual([...parseTicks('["x",3,"y"]')],['x','y']);
});

test('answers render as readable text for every item',()=>{
 for(const x of ITEMS.filter(i=>i.type!=='R')){const s=formatAnswer(x.answer,ANSWER_FORMAT[x.id]);assert.ok(s.length>0&&!/\[object|undefined|NaN/.test(s),x.id+': '+s);}
 // Items whose prompts number vertices 1–n must not show 0-based vertex numbers.
 const w5=formatAnswer(ITEMS.find(i=>i.id==='W5').answer,ANSWER_FORMAT.W5);assert.match(w5,/1→2 \d/);assert.doesNotMatch(w5,/\b0→|→0\b/);
 assert.match(formatAnswer(ITEMS.find(i=>i.id==='W4').answer,ANSWER_FORMAT.W4),/^D\(1\):\n +1 │/);
 assert.equal(formatAnswer(-2),'−2');
 assert.equal(formatAnswer(true),'yes');assert.equal(formatAnswer([1,2,3]),'1, 2, 3');
 assert.equal(formatAnswer({sortedPrefix:[8,15]}),'sorted prefix: 8, 15');assert.equal(formatAnswer([[0,null],[12,2]]),'0, ∞\n12, 2');assert.equal(formatAnswer([[0,null],[12,2]],{rowLabel:k=>k+1}),'1 │  0  ∞\n2 │ 12  2');
 assert.equal(formatAnswer({a:{b:1}}),'a:\n  b: 1');assert.equal(formatAnswer({t:[[],[5]]},{rowLabel:k=>k}),'t:\n  0 │ —\n  1 │ 5');assert.equal(formatAnswer([[[1]],[[2]]],{itemLabel:k=>'D('+k+')'}),'D(0):\n   1\nD(1):\n   2');
 assert.equal(formatAnswer(['A long sentence about the step.','Another long sentence here.']),'• A long sentence about the step.\n• Another long sentence here.');
 assert.equal(formatAnswer([{i:1,cost:2}]),'i 1, cost 2');assert.equal(formatAnswer([{k:1,e:['x']},{k:2,e:['y']}]),'1. k: 1\n   e: x\n2. k: 2\n   e: y');assert.equal(formatAnswer([]),'(none)');
});

test('random draws stay in the pool and avoid an immediate repeat',()=>{
 assert.equal(pickNext([],null),null);assert.equal(pickNext(['a'],'a'),'a');
 for(let i=0;i<50;i++){const r=pickNext(['a','b','c'],'b');assert.ok(r==='a'||r==='c');}
 assert.equal(pickNext(['a','b','c'],'a',()=>0.99),'c');
});

test('reference facts cover the topics that have no reference entries, each with an open source',()=>{
 for(const t of TOPICS){const has=ITEMS.some(x=>x.type==='R'&&x.topic===t.id)||REFERENCE_FACTS[t.id];assert.ok(has,t.id);}
 for(const f of Object.values(REFERENCE_FACTS))assert.ok(/^https:\/\//.test(f.source.url)&&f.source.license&&f.body.length>80);
});

test('the reference sheet stays short enough to print in at most six pages',()=>{
 // About 4,500 characters fill one two-column printed page at 9 pt; allow the checklist and headings.
 const chars=Object.values(REFERENCE_FACTS).reduce((s,f)=>s+f.body.length,0)+ITEMS.filter(x=>x.type==='R').reduce((s,x)=>s+x.title.length+x.body.length+120,0)+MASTERY.reduce((s,m)=>s+m.text.length,0)+TOPICS.length*200;
 assert.ok(chars<6*4500,'reference text is '+chars+' characters');
});

test('review, reference and mastery keep their own controls and shared navigation',()=>{
 assert.match(html,/<script type="module">import\{init\}from'\.\/reviews\/review-page\.js';init\(\);<\/script>/);
 for(const id of ['practice','reference','mastery','rv-topics','rv-new','rv-show','rv-solution','rv-right','rv-wrong','rv-tally'])assert.match(html,new RegExp(`id="${id}"`),id);
 assert.doesNotMatch(html,/id="ref-body"|id="mastery-list"/);
 const reference=readFileSync(new URL('../site/reference.html',import.meta.url),'utf8');
 const mastery=readFileSync(new URL('../site/mastery.html',import.meta.url),'utf8');
 assert.match(reference,/id="ref-print"/);assert.match(reference,/window.print/);
 assert.match(mastery,/id="mastery-clear"/);assert.match(mastery,/id="ref-print"/);assert.match(mastery,/reviews\/mastery-page.js/);
 for(const m of MASTERY)assert.match(mastery,new RegExp(`data-mastery="${m.id}"`));
 assert.match(html,/<header class="site-header">/);assert.match(html,/aria-current="page">Mixed review</);
 assert.match(html,/location.replace/);assert.match(html,/href="mastery.html"/);
});

test('init builds every section against a small DOM and saves ticks under the key',()=>{
 const els=new Map(),make=(tag='div')=>{const e={tag,children:[],listeners:{},dataset:{},hidden:false,disabled:false,checked:false,textContent:'',className:'',id:'',
  append(...k){this.children.push(...k)},replaceChildren(...k){this.children=k},addEventListener(t,f){this.listeners[t]=f},setAttribute(){},
  querySelectorAll(){const all=[];const walk=n=>{for(const c of n.children??[])if(c&&typeof c==='object'){if(c.tag==='input')all.push(c);walk(c);}};walk(this);return all;}};return e;};
 const doc={getElementById:id=>{if(!els.has(id))els.set(id,make());return els.get(id);},createElement:make};
 const mem=new Map(),store={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
 mem.set(STORAGE_KEY,JSON.stringify([MASTERY[0].id]));
 const r=init(doc,store);
 assert.equal(r.mastery,MASTERY.length);assert.equal(r.topics,TOPICS.length);
 assert.equal(doc.getElementById('ref-body').children.length,TOPICS.length);
 assert.match(doc.getElementById('mastery-count').textContent,new RegExp(`^1 of ${MASTERY.length} ticked$`));
 doc.getElementById('rv-new').listeners.click();assert.ok(doc.getElementById('rv-prompt').textContent.length>10);
 doc.getElementById('rv-show').listeners.click();assert.equal(doc.getElementById('rv-answer').hidden,false);assert.ok(doc.getElementById('rv-solution').textContent.length>0);
 doc.getElementById('rv-right').listeners.click();assert.equal(doc.getElementById('rv-tally').children.length,1);
 const boxes=doc.getElementById('mastery-list').querySelectorAll();assert.equal(boxes.length,MASTERY.length);
 boxes[1].checked=true;boxes[1].listeners.change();assert.deepEqual(JSON.parse(mem.get(STORAGE_KEY)),[MASTERY[0].id,MASTERY[1].id].sort());
 doc.getElementById('mastery-clear').listeners.click();assert.equal(mem.has(STORAGE_KEY),false);
 doc.getElementById('rv-none').listeners.click();doc.getElementById('rv-new').listeners.click();assert.match(doc.getElementById('rv-prompt').textContent,/Choose at least one topic/);
});
