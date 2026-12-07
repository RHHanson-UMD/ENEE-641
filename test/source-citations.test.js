import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,relative,extname} from 'node:path';

// Public pages cite sources by neutral identifiers only, e.g. "CLRS Chapter 34".
// Private file names (slide decks, PDFs, documents) must never appear under site/.
const site=fileURLToPath(new URL('../site/',import.meta.url));
const TEXT=new Set(['.html','.js','.mjs','.css','.json','.md','.txt','.svg','.xml','.webmanifest']);
const FILE_EXTENSION=/\.(pptx?|pdf|docx?)\b/i;
// Open-source URLs listed in content/open-sources.json are public references, not private files: exactly those
// URLs are removed from a line before it is checked. Any other PDF or document name is still flagged.
const REGISTERED=JSON.parse(readFileSync(new URL('../content/open-sources.json',import.meta.url),'utf8')).sources.map(s=>s.url).filter(u=>FILE_EXTENSION.test(u));
const unregistered=line=>REGISTERED.reduce((l,u)=>l.replaceAll(u,'').replaceAll(u.replaceAll('&','&amp;'),''),line);
const DECK_NAME=/\b(?:Chapter\d+[A-Za-z]*\d+[a-z]?-20\d\d|Class\d+[A-Z][a-z]+\d+-20\d\d)\b|TPUs \d+[A-Z][a-z]+20\d\d|first classes20\d\d/;

function walk(dir){
 return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  const path=join(dir,entry.name);
  return entry.isDirectory()?walk(path):[path];
 });
}

test('citation patterns catch private file names and accept neutral identifiers',()=>{
 for(const bad of ['ENEE 641 Chapter34Nov5-2026.pptx','GPUS and TPUs 24Nov2026.pptx','parallel algorithms first classes2026.ppt','Lecture 20.PDF','notes.docx','HW.doc','Class1Sept1-2026','Chapter18substituteOct1-2026','Chapter14Oct1b-2026']){
  assert.ok(FILE_EXTENSION.test(bad)||DECK_NAME.test(bad),'pattern misses '+bad);
 }
 for(const good of ['CLRS Chapter 34, Figure 34.13','GPUs and TPUs','Erickson, Algorithms, Ch. 12','Chapter 15 dynamic programming']){
  assert.ok(!FILE_EXTENSION.test(good)&&!DECK_NAME.test(good),'false positive on '+good);
 }
});

test('only exact registered open-source URLs are exempt from the file-name check',()=>{
 assert.ok(REGISTERED.length>0,'expected a registered PDF open source');
 const url=REGISTERED[0];
 assert.ok(!FILE_EXTENSION.test(unregistered(`<a href="${url}">reading</a>`)),'registered URL is exempt');
 assert.ok(FILE_EXTENSION.test(unregistered(`<a href="${url}">x</a> see notes.pdf`)),'other names on the line are still flagged');
 assert.ok(FILE_EXTENSION.test(unregistered('https://example.org/private/'+url.split('/').pop())),'the same file name elsewhere is flagged');
 assert.ok(FILE_EXTENSION.test(unregistered(url+'x.pdf')),'a longer URL is flagged');
});

test('no site file names or cites private slide, PDF or document files',()=>{
 const files=walk(site);
 assert.ok(files.length>20,'expected to scan the site tree');
 const offenders=[];
 for(const path of files){
  const rel=relative(site,path);
  if(FILE_EXTENSION.test(rel)) offenders.push(rel+': file of a restricted type');
  if(!TEXT.has(extname(path).toLowerCase())) continue;
  readFileSync(path,'utf8').split('\n').forEach((line,i)=>{
   const rest=unregistered(line),hit=rest.match(FILE_EXTENSION)||rest.match(DECK_NAME);
   if(hit) offenders.push(`${rel}:${i+1}: ${hit[0]}`);
  });
 }
 assert.deepEqual(offenders,[],'Use a neutral identifier (course, topic, textbook chapter) instead of a file name');
});
