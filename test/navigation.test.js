import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {COURSE} from '../scripts/lib/course-map.mjs';import {buildCourse} from '../scripts/build-sequence.mjs';import {walk,plain} from '../scripts/navigation.mjs';import {sourceGroups} from '../scripts/build-resources.mjs';import {MASTERY} from '../site/reviews/review-engine.js';
const root=fileURLToPath(new URL('../site/',import.meta.url));const files=new Map(walk(root).filter(f=>f.endsWith('.html')).map(f=>[path.relative(root,f).split(path.sep).join('/'),fs.readFileSync(f,'utf8')]));const registry=JSON.parse(fs.readFileSync(new URL('../content/open-sources.json',import.meta.url),'utf8'));
const attrs=s=>Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
function resolve(from,href){const u=new URL(href,'https://site.test/'+from);if(u.origin!=='https://site.test')return null;let name=decodeURIComponent(u.pathname.slice(1));if(name.endsWith('/'))name+='index.html';return {name,hash:decodeURIComponent(u.hash.slice(1))};}
test('all pages have identical normalized generated primary and secondary navigation',()=>{
 let canonical;
 for(const [name,text] of files){const blocks=[...text.matchAll(/<!-- site-nav -->([\s\S]*?)<!-- \/site-nav -->/g)];assert.equal(blocks.length,1,name);const block=blocks[0][1];
  const primary=block.match(/<nav class="site-nav"[\s\S]*?<\/nav>/)[0],tools=block.match(/<nav class="study-tools[^]*?<\/nav>/)[0];
  assert.deepEqual([...primary.matchAll(/<a[^>]+>(.*?)<\/a>/g)].map(m=>plain(m[1])),['Topics','Study guide','Resources','Search','All courses']);assert.deepEqual([...tools.matchAll(/<a[^>]+>(.*?)<\/a>/g)].map(m=>plain(m[1])),['Mixed review','Reference sheet','Mastery checks']);
  assert.doesNotMatch(primary,/href="#/);assert.doesNotMatch(text,/Learning path|href="#path"|id="path"/i);assert.doesNotMatch(text,/https:\/\/rhhanson-umd.github.io\/(?:resources.html|#resources)/);
  const normalized=block.replace(/ aria-current="page"/g,'').replace(/href="([^"]+)"/g,(m,href)=>{const u=resolve(name,href);return u?`href="/${u.name}${u.hash?'#'+u.hash:''}"`:m;});canonical??=normalized;assert.equal(normalized,canonical,name);
 }
});
test('every internal HTML file, fragment and local asset link resolves',()=>{
 for(const [name,text] of files){const clean=text.replace(/<!--[^]*?-->/g,'').replace(/<script[^]*?<\/script>/g,'');for(const m of clean.matchAll(/<(?:a|link|script|img)\b[^>]*>/g)){
 const a=attrs(m[0]),href=a.href||a.src;if(!href||/^(?:mailto:|javascript:|data:)/.test(href))continue;const target=resolve(name,href);if(!target)continue;const disk=path.join(root,target.name);assert.ok(fs.existsSync(disk),name+' → '+href);if(target.hash){const body=files.get(target.name);assert.ok(body&&new RegExp(`\\bid=["']${target.hash.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}["']`).test(body),name+' → '+href);}
 }}
});
test('study guide follows all Topics titles and areas, with working topic tools',()=>{
 const guide=files.get('study-guide.html'),index=files.get('index.html');const titles=[...guide.matchAll(/data-study-topic="([^"]+)"/g)].map(m=>m[1]);assert.deepEqual(titles,COURSE.PARTS.flatMap(g=>g.topics.map(t=>t.id)));
 let position=0;for(const g of COURSE.PARTS){position=index.indexOf(g.title,position);assert.ok(position>=0,g.title);for(const t of g.topics){const outline=t.status==='outline';const row=guide.match(new RegExp(`<li data-study-topic="${t.id}"${outline?' data-outline':''}>([^]*?)<\\/li>`))[1];assert.ok(row.includes(`<h3>${t.title}</h3>`));assert.ok(row.includes(`href="${t.href}"`));assert.ok(row.includes(`href="reference.html#${t.id}"`));
  // An outline topic links its outline page and its reference entry; it has no lesson, practice or mastery checks.
  if(outline){assert.ok(row.includes(`<a href="${t.href}">Outline</a>`),t.id);assert.ok(t.href.startsWith('topics/'),t.id);assert.doesNotMatch(row,/mastery\.html|review\.html|>Lesson</,t.id);}else assert.ok(row.includes(`href="mastery.html#${t.id}"`));}}
 assert.equal(COURSE.PARTS.flatMap(g=>g.topics).filter(t=>t.status==='outline').length,4,'four outline topics');
 for(const page of ['exam-1.html','exam-2.html','exam-2-practice.html'])assert.equal((guide.match(new RegExp('href="reviews/'+page+'"','g'))||[]).length,1);
});
test('existing mastery items and storage identity survive the split; old fragments have destinations',()=>{
 const mastery=files.get('mastery.html');for(const m of MASTERY){assert.equal((mastery.match(new RegExp('data-mastery="'+m.id+'"','g'))||[]).length,1,m.id);assert.ok(mastery.includes(m.text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')),m.id);}
 const old=files.get('review.html');for(const id of ['reference','mastery'])assert.ok(old.includes(`id="${id}"`)&&files.get(id+'.html').includes(`id="${id}"`));assert.match(old,/location.replace/);
});
test('course build is byte-idempotent and --check covers all generated pages and search index',()=>{
 const result=buildCourse(files,registry);for(const [name,text] of result)assert.equal(text,name==='search-index.json'?fs.readFileSync(path.join(root,name),'utf8'):files.get(name),name);assert.deepEqual(buildCourse(new Map([...result].filter(([n])=>n.endsWith('.html'))),registry),result);
});
test('resources cover sources from all HTML pages and reject missing licence entries',()=>{
 const groups=sourceGroups(files,registry);assert.ok(groups.length>0);assert.ok(groups.some(g=>g.name==='reference.html'));assert.ok(groups.some(g=>g.name==='review.html'));const resources=files.get('resources.html');for(const g of groups){assert.ok(resources.includes(`href="${g.name}"`));for(const s of g.sources){assert.ok(resources.includes(s.url.replaceAll('&','&amp;')));assert.ok(resources.includes(s.license));}}
 const changed=new Map(files);changed.set('extra.html','<a href="https://example.org/unknown">Unknown</a>');assert.throws(()=>sourceGroups(changed,registry),/Missing source entry/);
});

test('topic config edits update the index and study guide together',()=>{
 const topic=COURSE.PARTS[0].topics[0],old=topic.title;try{topic.title='A changed topic label';const changed=buildCourse(files,registry);assert.ok(changed.get('index.html').includes('<h3>A changed topic label</h3>'));assert.ok(changed.get('study-guide.html').includes('<h3>A changed topic label</h3>'));}finally{topic.title=old;}
});

test('visible navigation and study-page wording is neutral',()=>{
 for(const [name,html] of files){const visible=plain(html.replace(/<!--[^]*?-->/g,'').replace(/<(head|script|style)\b[^>]*>[^]*?<\/\1>/gi,'')).replace(/\s+/g,' ');
  assert.doesNotMatch(visible,/\b(?:the instructor|in class)\b/i,name);
  assert.equal((visible.match(/\bthe course\b/gi)||[]).length,name==='resources.html'?1:0,name);
 }
});
