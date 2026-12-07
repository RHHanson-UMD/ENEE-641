import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TOPIC_GROUPS} from '../site/visualizations/course-sequence.js';

const site=new URL('../site/',import.meta.url);
const topics=TOPIC_GROUPS.flatMap(g=>g.topics);
const ids=page=>new Set([...readFileSync(new URL(page,site),'utf8').matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));

test('every topic lesson anchor exists on its target page',()=>{
 const cache=new Map();
 for(const t of topics){
  const [page,anchor]=t.href.split('#');
  if(!anchor)continue;
  if(!cache.has(page))cache.set(page,ids(page));
  assert.ok(cache.get(page).has(anchor),`${t.id}: ${t.href}`);
 }
});

test('foundations topics each open their own section',()=>{
 const rows=topics.filter(t=>t.href.startsWith('visualizations/foundations.html'));
 assert.ok(rows.length>=6);
 const anchors=rows.map(t=>t.href.split('#')[1]);
 assert.ok(anchors.every(Boolean));
 assert.equal(new Set(anchors).size,anchors.length);
 const by=Object.fromEntries(rows.map(t=>[t.id,t.href.split('#')[1]]));
 assert.equal(by['algorithmic-reasoning'],'ram');
 assert.equal(by['asymptotic-analysis'],'asymptotics');
 assert.equal(by['recurrences'],'growth');
});

test('index cards and study guide use the topic lesson links',()=>{
 const index=readFileSync(new URL('index.html',site),'utf8');
 const guide=readFileSync(new URL('study-guide.html',site),'utf8');
 for(const t of topics.filter(t=>t.href.startsWith('visualizations/foundations.html'))){
  assert.ok(index.includes(`href="./${t.href}"`),t.id);
  const row=guide.match(new RegExp(`<li data-study-topic="${t.id}">([^]*?)</li>`))[1];
  assert.ok(row.includes(`href="${t.href}">Lesson</a>`),t.id);
 }
});

// Topics that deliberately share one lesson link. Any other shared link fails.
const SHARED=[
 ['visualizations/balanced-deletion.html',['deletion-with-invariant-verification','deletion-with-invariant-verification-2']],
 ['visualizations/approximation-lab.html#subset',['trim-candidate-sums','subset-sum-approximation']],
];

test('every topic has its own lesson link, apart from the listed shared pairs',()=>{
 const by=new Map();
 for(const t of topics){if(!by.has(t.href))by.set(t.href,[]);by.get(t.href).push(t.id);}
 const shared=[...by].filter(([,ids])=>ids.length>1).map(([href,ids])=>[href,ids.slice().sort()]);
 assert.deepEqual(new Map(shared),new Map(SHARED.map(([href,ids])=>[href,ids.slice().sort()])));
});

test('the two deletion topics have distinct titles',()=>{
 const title=id=>topics.find(t=>t.id===id).title;
 assert.equal(title('deletion-with-invariant-verification'),'Red-black deletion (beyond the core)');
 assert.equal(title('deletion-with-invariant-verification-2'),'2–3-tree deletion');
 assert.equal(new Set(topics.map(t=>t.title)).size,topics.length);
});
