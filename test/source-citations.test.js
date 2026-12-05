import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,relative,extname} from 'node:path';

// Public pages cite instructor material by neutral identifiers only, e.g.
// "ENEE 641 instructor slides, Chapter 34 (lecture of November 5, 2026), slide 27".
// Private file names (slide decks, PDFs, documents) must never appear under site/.
const site=fileURLToPath(new URL('../site/',import.meta.url));
const TEXT=new Set(['.html','.js','.mjs','.css','.json','.md','.txt','.svg','.xml','.webmanifest']);
const FILE_EXTENSION=/\.(pptx?|pdf|docx?)\b/i;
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
 for(const good of ['ENEE 641 instructor slides, Chapter 34 (lecture of November 5, 2026), slide 27','ENEE 641 instructor slides, GPUs and TPUs (lecture of November 24, 2026)','the source PowerPoint’s slides 1–4','Chapter 15 dynamic programming']){
  assert.ok(!FILE_EXTENSION.test(good)&&!DECK_NAME.test(good),'false positive on '+good);
 }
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
   const hit=line.match(FILE_EXTENSION)||line.match(DECK_NAME);
   if(hit) offenders.push(`${rel}:${i+1}: ${hit[0]}`);
  });
 }
 assert.deepEqual(offenders,[],'Use a neutral identifier (course, source type, topic, lecture date, slide numbers) instead of a file name');
});
