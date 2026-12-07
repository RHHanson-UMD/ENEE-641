// Writes the course order from site/visualizations/course-sequence.js into
// site/index.html (part headings, lead cards, chapter groups, Part VII cards, reviews) and
// the "Builds on / Next" nav of each lesson page. Run with --check to verify only.
import {readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';import {fileURLToPath} from 'node:url';
import {walk,applyHeader,onPage,onPageProblems,migrateAnchors,studyGuide,shell,applyCatalogTopics} from './navigation.mjs';
import {studyPages} from './build-study-pages.mjs';
import {resources} from './build-resources.mjs';
import {indexText} from './build-search-index.js';
import {PARTS,REVIEWS,SEQUENCE,TOPIC_GROUPS,LESSON_REVIEWS} from '../site/visualizations/course-sequence.js';

const site=new URL('../site/',import.meta.url);
const read=f=>readFileSync(new URL(f,site),'utf8');
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
export const OPEN='<!-- lesson-sequence -->',CLOSE='<!-- /lesson-sequence -->';

export function renderNav(page){
 const i=SEQUENCE.findIndex(x=>x.page===page);
 if(i<0)throw new Error('not in sequence: '+page);
 const parts=[];
 // The exam review for this lesson, from config: always the first, full-width line of the bar.
 const review=LESSON_REVIEWS[page];
 if(review)parts.push(`<span class="lesson-review">Review: <a href="../reviews/exam-${review}.html">Exam ${review}</a></span>`);
 if(i>0)parts.push(`<span>Builds on: <a href="./${SEQUENCE[i-1].page}" rel="prev">${esc(SEQUENCE[i-1].title)}</a></span>`);
 if(i<SEQUENCE.length-1)parts.push(`<span>Next: <a href="./${SEQUENCE[i+1].page}" rel="next">${esc(SEQUENCE[i+1].title)}</a></span>`);
 return `${OPEN}<nav class="lesson-sequence" aria-label="Lesson sequence">${parts.join('')}</nav>${CLOSE}`;
}

export function applyNav(html,page){
 const block=renderNav(page);
 const a=html.indexOf(OPEN);
 if(a>=0){const b=html.indexOf(CLOSE,a);if(b<0)throw new Error('unclosed sequence block');return html.slice(0,a)+block+html.slice(b+CLOSE.length);}
 const m=html.indexOf('</main>');if(m<0||html.indexOf('</main>',m+1)>=0)throw new Error('need exactly one </main> in '+page);
 return html.slice(0,m)+block+'\n'+html.slice(m);
}

const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
/** The "Subject map" strip above the catalog: one card per part, numbered like the part, linking to its part heading. */
export function renderTopics(){return `<div class="topics">${TOPIC_GROUPS.map((g,i)=>`<a class="topic" href="#${g.id}"><span>${ROMAN[i]}</span>${esc(g.title.replace(/^Part [IVX]+: /,''))}</a>`).join('')}</div>`;}
export function applyTopics(html){const m=html.match(/<div class="topics">(?:<(div|a) class="topic"[^>]*>[\s\S]*?<\/\1>)*<\/div>/);if(!m)throw new Error('topics strip not found');return html.replace(m[0],()=>renderTopics());}
const CAT_OPEN='<div class="chapter-catalog" aria-label="Interactive lessons by chapter">';
export function applyIndex(html){
 const a=html.indexOf(CAT_OPEN);if(a<0)throw new Error('catalog not found');
 const r=html.indexOf('<div class="exam-review-links"',a);if(r<0)throw new Error('reviews not found');
 // The review block ends at the close of the catalog: find its matching </div>.
 let depth=0,end=-1;
 for(const m of html.slice(r).matchAll(/<div\b[^>]*>|<\/div>/g)){depth+=m[0]==='</div>'?-1:1;if(depth===0){end=r+m.index+6;break;}}
 if(end<0)throw new Error('unbalanced reviews block');
 const body=html.slice(a+CAT_OPEN.length,r);
 const groups=new Map();
 for(const m of body.matchAll(/<details class="chapter-group" id="chapter-(\d+)">[\s\S]*?<\/details>/g))groups.set(+m[1],m[0]);
 let rest=body;for(const g of groups.values())rest=rest.replace(g,'');
 const cards=new Map();
 for(const m of rest.matchAll(/<div class="demo-card"[^>]*>(?:(?!<div class="demo-card")[\s\S])*?href="\.\/visualizations\/([\w-]+\.html)"[^>]*>[^<]*<\/a><\/div>/g))cards.set(m[1],m[0]);
 for(const c of cards.values())rest=rest.replace(c,'');
 rest=rest.replace(/<h3 class="part-heading"[^>]*>[^<]*<\/h3>/g,'');
 // First run only: the catalog used to close before the Part VII cards; it now wraps everything.
 const closeAfter=rest.trim()==='</div>';
 if(rest.trim()&&!closeAfter)throw new Error('unexpected catalog content: '+rest.trim().slice(0,200));
 const used=new Set(),out=[];
 for(const p of PARTS){
  out.push(`<h3 class="part-heading" id="${p.id}">${esc(p.title)}</h3>`);
  for(const c of p.lead??[]){if(!cards.has(c))throw new Error('missing card '+c);out.push(cards.get(c));used.add(c);}
  for(const c of p.chapters??[]){if(!groups.has(c))throw new Error('missing chapter '+c);out.push(groups.get(c));used.add('c'+c);}
  for(const c of p.cards??[]){if(!cards.has(c))throw new Error('missing card '+c);out.push(cards.get(c));used.add(c);}
 }
 for(const c of groups.keys())if(!used.has('c'+c))throw new Error('chapter not placed: '+c);
 for(const c of cards.keys())if(!used.has(c))throw new Error('card not placed: '+c);
 const reviews=html.slice(r,end).replace(/^<div class="exam-review-links"[^>]*>/,'').replace(/<\/div>$/,'');
 out.push(`<h3 class="part-heading" id="${REVIEWS.id}">${esc(REVIEWS.title)}</h3>`);
 out.push(`<div class="exam-review-links" aria-label="Reviews">${reviews}</div>`);
 return html.slice(0,a)+CAT_OPEN+'\n'+out.join('\n')+(closeAfter?'</div>':'')+html.slice(end);
}


export function buildCourse(files,registry){
 const result=new Map(files);
 result.set('index.html',applyCatalogTopics(applyTopics(applyIndex(result.get('index.html')))).replace(/<section class="course-section alt" id="path">[\s\S]*?<\/section>/,'').replaceAll('href="#path"','href="#topics"').replace(/^[ \t]+$/gm,''));
 for(const item of SEQUENCE){const name='visualizations/'+item.page;result.set(name,applyNav(result.get(name),item.page));}
 result.set('study-guide.html',studyGuide());
 for(const [name,text] of Object.entries(studyPages()))result.set(name,text);
 result.set('search.html',shell('Search','<h1>Search</h1><form id="sr-form" role="search"><label for="sr-q">Search topics</label><input id="sr-q" type="search"><label for="sr-scope">Scope</label><select id="sr-scope"><option value="course">This course</option><option value="all">All courses</option></select><button type="submit">Search</button></form><p id="sr-status" role="status"></p><p id="sr-note" role="status"></p><ol id="sr-results"></ol>','<script type="module" src="visualizations/search.js"></script>'));
 for(const [name,text] of result){const rel=path.posix.relative(path.posix.dirname(name),'resources.html');result.set(name,onPage(applyHeader(migrateAnchors(text.replace(/href="https:\/\/rhhanson-umd\.github\.io\/(?:resources\.html|#resources)"/g,`href="${rel}"`)),name),name));}
 result.set('resources.html',onPage(resources(result,registry),'resources.html'));
 const problems=[...result].filter(([name])=>name.endsWith('.html')).flatMap(([name,text])=>onPageProblems(text,name));if(problems.length)throw new Error(problems.join('\n'));
 result.set('search-index.json',indexText(result));return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const check=process.argv.includes('--check'),root=fileURLToPath(site);const files=new Map(walk(root).filter(f=>f.endsWith('.html')).map(f=>[path.relative(root,f).split(path.sep).join('/'),readFileSync(f,'utf8')]));const registry=JSON.parse(readFileSync(new URL('../content/open-sources.json',import.meta.url),'utf8'));const outputs=buildCourse(files,registry),stale=[];
 for(const [name,text] of outputs){let before;try{before=read(name);}catch{}if(before!==text){stale.push(name);if(!check)writeFileSync(new URL(name,site),text);}}
 if(check&&stale.length){console.error('stale: '+stale.join(', '));process.exit(1);}console.log((check?'checked ':'updated ')+(check?outputs.size:stale.length)+' file(s)');
}
