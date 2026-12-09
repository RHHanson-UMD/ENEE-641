// Writes the course order from content/course-plan.json (the single source of order, with card text from
// content/course-cards.json) into site/index.html (subject-map strip, part headings, lone cards, chapter groups,
// outline cards, reviews), the "Builds on / Next" bar of every lesson and outline page, the outline pages under
// site/topics/, the study guide, reference sheet and mastery checks; then refreshes navigation, Resources and search.
// Run with --check to verify only (exit 1 if anything is stale).
import {existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import path from 'node:path';import {fileURLToPath} from 'node:url';
import {walk,applyHeader,onPage,onPageProblems,migrateAnchors,studyGuide,shell} from './navigation.mjs';
import {studyPages,referenceProblems} from './build-study-pages.mjs';
import {resources} from './build-resources.mjs';
import {indexText} from './build-search-index.js';
import {outlineOutput} from './build-outlines.mjs';
import {loadPlan,loadSources,validatePlan} from './lib/plan.mjs';
import {COURSE,courseMap,loadCards} from './lib/course-map.mjs';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const OPEN='<!-- lesson-sequence -->',CLOSE='<!-- /lesson-sequence -->';
export const REVIEWS={id:'part-reviews',title:'Reviews'};
const rel=(from,to)=>{const r=path.posix.relative(path.posix.dirname(from),to);return r.startsWith('.')?r:'./'+r;};

/** The bar at the foot of a lesson or outline page: its exam review (lessons, from the card file) first, then its
 *  neighbours on the reading path (titles are HTML). */
export function renderNav(href,map=COURSE){
 const P=map.PATH,i=P.findIndex(x=>x.href===href);
 if(i<0)throw new Error('not on the reading path: '+href);
 const parts=[];
 const review=map.LESSON_REVIEWS[path.posix.basename(href)];
 if(review&&P[i].status==='lesson')parts.push(`<span class="lesson-review">Review: <a href="../reviews/exam-${review}.html">Exam ${review}</a></span>`);
 if(i>0)parts.push(`<span>Builds on: <a href="${rel(href,P[i-1].href)}" rel="prev">${P[i-1].title}</a></span>`);
 if(i<P.length-1)parts.push(`<span>Next: <a href="${rel(href,P[i+1].href)}" rel="next">${P[i+1].title}</a></span>`);
 return `${OPEN}<nav class="lesson-sequence" aria-label="Lesson sequence">${parts.join('')}</nav>${CLOSE}`;
}

export function applyNav(html,href,map=COURSE){
 const block=renderNav(href,map);
 const a=html.indexOf(OPEN);
 if(a>=0){const b=html.indexOf(CLOSE,a);if(b<0)throw new Error('unclosed sequence block');return html.slice(0,a)+block+html.slice(b+CLOSE.length);}
 const m=html.indexOf('</main>');if(m<0||html.indexOf('</main>',m+1)>=0)throw new Error('need exactly one </main> in '+href);
 return html.slice(0,m)+block+'\n'+html.slice(m);
}

/** The "Subject map" strip above the catalog: one card per part, numbered like the part, linking to its part heading. */
export function renderTopics(map=COURSE){return `<div class="topics">${map.PARTS.map((g,i)=>`<a class="topic" href="#${g.id}"><span>${g.title.match(/^Part ([IVX]+):/)[1]}</span>${g.name}</a>`).join('')}</div>`;}
export function applyTopics(html,map=COURSE){const m=html.match(/<div class="topics">(?:<(div|a) class="topic"[^>]*>[\s\S]*?<\/\1>)*<\/div>/);if(!m)throw new Error('topics strip not found');return html.replace(m[0],()=>renderTopics(map));}

const CAT_OPEN='<div class="chapter-catalog" aria-label="Interactive lessons by chapter">';
/** One index card: a lesson card from the card file, or an outline card from the plan. */
export const renderCard=c=>c.status==='outline'
 ?`<div class="demo-card demo-outline"><div><div class="demo-kicker">Outline</div><h3>${c.title}</h3><p>${c.description}</p></div><a class="demo-btn" href="./${c.href}">Open outline &rarr;</a></div>`
 :`<div class="demo-card"><div><div class="demo-kicker">${c.kicker}</div><h3>${c.title}</h3><p>${c.description}</p></div><a class="demo-btn" href="./${c.href}">${c.button}</a></div>`;
const renderUnit=u=>u.kind==='chapter'
 ?`<details class="chapter-group" id="chapter-${u.number}"><summary><span class="chapter-name"><span class="chapter-number">CHAPTER ${u.number}</span><strong>${u.title}</strong></span><span class="chapter-count">${u.cards.length} lesson${u.cards.length===1?'':'s'} <span aria-hidden="true" class="chapter-chevron">⌄</span></span></summary><div class="chapter-lessons">${u.cards.map(renderCard).join('\n')}</div></details>`
 :u.cards.map(renderCard).join('\n');
/** The index catalog, from the part headings to the end of the reviews block; the review cards are kept as they are. */
export function applyIndex(html,map=COURSE){
 const a=html.indexOf(CAT_OPEN);if(a<0||html.indexOf(CAT_OPEN,a+1)>=0)throw new Error('need exactly one catalog');
 const r=html.indexOf('<div class="exam-review-links"',a);if(r<0)throw new Error('reviews not found');
 // The review block ends at its matching </div>.
 let depth=0,end=-1;
 for(const m of html.slice(r).matchAll(/<div\b[^>]*>|<\/div>/g)){depth+=m[0]==='</div>'?-1:1;if(depth===0){end=r+m.index+6;break;}}
 if(end<0)throw new Error('unbalanced reviews block');
 const reviews=html.slice(r,end).replace(/^<div class="exam-review-links"[^>]*>/,'').replace(/<\/div>$/,'');
 const out=[];
 for(const p of map.PARTS){out.push(`<h3 class="part-heading" id="${p.id}">${p.title}</h3>`);for(const u of p.units)out.push(renderUnit(u));}
 out.push(`<h3 class="part-heading" id="${REVIEWS.id}">${REVIEWS.title}</h3>`);
 out.push(`<div class="exam-review-links" aria-label="Reviews">${reviews}</div>`);
 return html.slice(0,a)+CAT_OPEN+'\n'+out.join('\n')+html.slice(end);
}

/** Every generated output: site path → text, or null to remove a generated outline page. */
export function buildCourse(files,registry,map=COURSE){
 const result=new Map(files);
 for(const [name,text] of outlineOutput(files,map.plan,registry)){if(text===null)result.delete(name);else result.set(name,text);}
 result.set('index.html',applyTopics(applyIndex(result.get('index.html'),map),map).replace(/<section class="course-section alt" id="path">[\s\S]*?<\/section>/,'').replaceAll('href="#path"','href="#topics"').replace(/^[ \t]+$/gm,''));
 for(const item of map.PATH){const text=result.get(item.href);if(text===undefined)throw new Error('missing '+item.href);result.set(item.href,applyNav(text,item.href,map));}
 const problems=referenceProblems(result.get('reference.html')??'',map);if(problems.length)throw new Error(problems.join('\n'));
 result.set('study-guide.html',studyGuide(map));
 for(const [name,text] of Object.entries(studyPages(map)))result.set(name,text);
 result.set('search.html',shell('Search','<h1>Search</h1><form id="sr-form" role="search"><label for="sr-q">Search topics</label><input id="sr-q" type="search"><label for="sr-scope">Scope</label><select id="sr-scope"><option value="course">This course</option><option value="all">All courses</option></select><button type="submit">Search</button></form><p id="sr-status" role="status"></p><p id="sr-note" role="status"></p><ol id="sr-results"></ol>','<script type="module" src="visualizations/search.js"></script>'));
 for(const [name,text] of result){const rel=path.posix.relative(path.posix.dirname(name),'resources.html');result.set(name,onPage(applyHeader(migrateAnchors(text.replace(/href="https:\/\/rhhanson-umd\.github\.io\/(?:resources\.html|#resources)"/g,`href="${rel}"`)),name),name));}
 result.set('resources.html',onPage(resources(result,registry,map),'resources.html'));
 const bad=[...result].filter(([name])=>name.endsWith('.html')).flatMap(([name,text])=>onPageProblems(text,name));if(bad.length)throw new Error(bad.join('\n'));
 result.set('search-index.json',indexText(result,map));
 for(const name of files.keys())if(!result.has(name))result.set(name,null);
 return result;
}

export const readSite=dir=>new Map(walk(dir).filter(f=>f.endsWith('.html')).map(f=>[path.relative(dir,f).split(path.sep).join('/'),readFileSync(f,'utf8')]));
/** Builds the site under root from its own plan, cards and sources; writes (or with check, lists) every stale file. */
export function buildSequence(root=ROOT,{check=false}={}){
 const site=path.join(root,'site'),files=readSite(site),plan=loadPlan(root),registry=loadSources(root);
 validatePlan(plan,{files,sources:registry});
 const map=root===ROOT?COURSE:courseMap(plan,loadCards(root),registry);
 const stale=[];
 for(const [name,text] of buildCourse(files,registry,map)){
  const file=path.join(site,name),exists=existsSync(file);
  if(text===null?!exists:exists&&readFileSync(file,'utf8')===text)continue;
  stale.push(name);if(check)continue;
  if(text===null)rmSync(file);else{mkdirSync(path.dirname(file),{recursive:true});writeFileSync(file,text);}
 }
 if(check&&stale.length)throw new Error('stale: '+stale.join(', ')+' (run node scripts/build-sequence.mjs)');
 return stale;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const check=process.argv.includes('--check');let stale;
 try{stale=buildSequence(ROOT,{check});}catch(err){console.error(err.message);process.exit(1);}
 console.log(check?'checked: up to date':'updated '+stale.length+' file(s)');
}
