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
