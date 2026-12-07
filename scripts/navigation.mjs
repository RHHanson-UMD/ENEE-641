import fs from 'node:fs';import path from 'node:path';
import {COURSE_NAV,TOPIC_GROUPS,SEQUENCE} from '../site/visualizations/course-sequence.js';
export const e=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const plain=s=>s.replace(/<[^>]*>/g,'').replaceAll('&amp;','&').replaceAll('&ndash;','–').replaceAll('&rarr;','→');
export const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(d,x.name)):[path.join(d,x.name)]).sort();
export function header(file){const rel=href=>{let [name,hash]=href.split('#');return (path.posix.relative(path.posix.dirname(file),name)||path.posix.basename(name))+(hash?'#'+hash:'');};const links=rows=>rows.map(([title,href])=>`<a href="${e(rel(href))}"${href.split('#')[0]===file?' aria-current="page"':''}>${title}</a>`).join('');return `<!-- site-nav --><header class="site-header"><div class="container nav-row"><div class="brand"><a class="brand-mark" href="https://rhhanson-umd.github.io/" aria-label="RHH. Learning Lab home: all courses">RHH<span>.</span></a><a class="brand-label" href="${rel('index.html')}"><strong>${e(COURSE_NAV.brand.split(' / ')[0])}</strong><small>Learning Lab · RHHanson / UMD</small></a></div><nav class="site-nav" aria-label="Primary">${links(COURSE_NAV.primary)}<a href="https://rhhanson-umd.github.io/">All courses</a></nav><div class="nav-actions"><button class="theme-button" id="theme-toggle" type="button" aria-label="Toggle theme" title="Toggle theme">☾</button><a class="nav-github" href="${COURSE_NAV.source}" target="_blank" rel="noopener noreferrer">Source ↗</a></div></div></header><nav class="study-tools container" aria-label="Study tools">${links(COURSE_NAV.tools)}</nav><!-- /site-nav -->`;}
export function applyHeader(text,file){const block=header(file);if(text.includes('<!-- site-nav -->'))return text.replace(/<!-- site-nav -->[\s\S]*?<!-- \/site-nav -->/,()=>block);const old=text.match(/<header\b[^>]*>[\s\S]*?<\/header>/);if(old)return text.replace(old[0],()=>block);return text.replace(/<body\b[^>]*>/,m=>m+block);}
export function shell(title,body,extra=''){return `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)} | ENEE 641 Learning Lab</title><meta name="description" content="${e(title)}"><link rel="icon" href="assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="assets/styles.css"><script src="assets/course.js" defer></script>${extra}</head><body><a class="skip-link" href="#main">Skip to content</a>${header(title==='Study guide'?'study-guide.html':title==='Resources'?'resources.html':title==='Search'?'search.html':title==='Reference sheet'?'reference.html':'mastery.html')}<main id="main" class="container study-page">${body}</main><footer><div class="container footer-row"><div class="footer-links"><a href="https://rhhanson-umd.github.io/">All courses ↗</a><a href="resources.html">Resources</a><a href="https://github.com/RHHanson-UMD/RHHanson-UMD.github.io/blob/main/docs/RIGHTS.md" rel="noopener noreferrer">Rights &amp; takedown</a></div></div></footer></body></html>\n`;}
// "On this page" row: written right after the study-tools bar in its own .container, so its
// left edge lines up with the brand at every width. Links: the page's own in-page links if there
// are 2 or more; otherwise its top-level sections (section ids, labelled by their h2) or, on a page
// without section ids, its h2 ids; never h3. Fewer than 2 links, or the index page: no row.
export const ROW_OPEN='<!-- on-this-page -->',ROW_CLOSE='<!-- /on-this-page -->';
const ROW_NAV=/<nav class="on-this-page"[^>]*>([\s\S]*?)<\/nav>/;
const h2Text=s=>s.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
export function sectionLinks(main){
 // A section counts when it has an id and its own h2 (not one inside a nested section), and no
 // enclosing section already counts; so wrapper sections without a heading are looked through.
 const stack=[],found=[];
 for(const m of main.matchAll(/<section\b([^>]*)>|<\/section>|<h2\b[^>]*>([\s\S]*?)<\/h2>/g)){
  if(m[0].startsWith('<section'))stack.push({id:m[1].match(/\bid="([^"]+)"/)?.[1],at:m.index,label:null});
  else if(m[0]==='</section>'){const f=stack.pop();if(f?.id&&f.label&&!stack.some(x=>x.id&&x.label))found.push(f);}
  else{const f=stack[stack.length-1];if(f&&f.label===null&&h2Text(m[2]))f.label=h2Text(m[2]);}
 }
 if(/<section\b[^>]*\bid="/.test(main))return found.sort((x,y)=>x.at-y.at).map(f=>({href:'#'+f.id,label:f.label}));
 return [...main.matchAll(/<h2\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].map(m=>({href:'#'+m[1],label:h2Text(m[2])})).filter(l=>l.label);
}
export function onPage(text,name=''){
 const own=[...(text.match(ROW_NAV)?.[1]??'').matchAll(/<a\b[^>]*href="(#[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(m=>({href:m[1],label:m[2]}));
 text=text.includes(ROW_OPEN)?text.replace(/\n?<!-- on-this-page -->[\s\S]*?<!-- \/on-this-page -->/,''):text.replace(ROW_NAV,'');
 if(ROW_NAV.test(text))throw new Error(name+': more than one on-this-page row');
 if(name==='index.html')return text;
 const links=own.length>=2?own:sectionLinks(text.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]??'');
 if(links.length<2)return text;
 const close='<!-- /site-nav -->',at=text.indexOf(close);if(at<0)throw new Error(name+': missing site-nav block');
 const row=`${ROW_OPEN}<div class="container"><nav class="on-this-page" aria-label="On this page">${links.map(l=>`<a href="${l.href}">${l.label}</a>`).join('')}</nav></div>${ROW_CLOSE}`;
 return text.slice(0,at+close.length)+'\n'+row+text.slice(at+close.length);
}
/** Problems with a page's row: one row at most, never on the index, a direct child of the header-aligned .container after the study tools, 2+ links. */
export function onPageProblems(text,name=''){
 const rows=[...text.matchAll(/<nav class="on-this-page"/g)].length;if(!rows)return [];
 const problems=[];if(rows>1)problems.push(name+': more than one on-this-page row');if(name==='index.html')problems.push(name+': the index has no on-this-page row');
 const block=text.match(/<\/nav><!-- \/site-nav -->\n<!-- on-this-page --><div class="container"><nav class="on-this-page" aria-label="On this page">([\s\S]*?)<\/nav><\/div><!-- \/on-this-page -->/);
 if(!block)problems.push(name+': row is not a direct child of the header-aligned .container after the study tools');
 else if([...block[1].matchAll(/<a\b/g)].length<2)problems.push(name+': row has fewer than 2 links');
 return problems;
}
export function studyGuide(){return shell('Study guide','<h1>Study guide</h1><p>Every topic, in order, with its lesson, practice, reference entry and mastery checks.</p>'+TOPIC_GROUPS.map(g=>`<section id="${g.id}"><h2>${g.title}</h2><ul>`+g.topics.map(t=>`<li data-study-topic="${t.id}"><h3>${t.title}</h3><a href="${t.href}">Lesson</a> · <a href="review.html">Practice</a> · <a href="reference.html#${t.id}">Reference</a> · <a href="mastery.html#${t.id}">Mastery</a></li>`).join('')+'</ul></section>').join('')+'<section id="exam-reviews"><h2>Exam reviews</h2><ul><li><a href="reviews/exam-1.html">Exam review: foundations</a></li><li><a href="reviews/exam-2.html">Exam review: advanced topics</a></li><li><a href="reviews/exam-2-practice.html">Exam practice</a></li></ul></section>');}
export function migrateAnchors(text){if(text.includes('<!-- site-nav -->')||text.includes('class="on-this-page"'))return text;const old=text.match(/<header\b[\s\S]*?<\/header>/)?.[0]||'';const nav=old.match(/<nav\b[\s\S]*?<\/nav>/)?.[0]||'';const links=[...nav.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].filter(m=>(m[1].startsWith('#')&&!['#path','#topics'].includes(m[1]))||m[1].includes('/exam-')).map(m=>({href:m[1],title:plain(m[2])}));if(!links.length)return text;const main=text.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1]||'';links.sort((a,b)=>{const ia=main.indexOf(`id="${a.href.slice(1)}"`),ib=main.indexOf(`id="${b.href.slice(1)}"`);return (ia<0?Infinity:ia)-(ib<0?Infinity:ib);});return text.replace(/<main\b[^>]*>/,m=>m+'<nav class="on-this-page" aria-label="On this page">'+links.map(l=>`<a href="${l.href}">${e(l.title)}</a>`).join('')+'</nav>');}
// Preserve the chapter-card layout while taking all topic text/targets from config.
export function applyCatalogTopics(text){const end=text.indexOf('<div class="exam-review-links"'),head=text.slice(0,end),tail=text.slice(end);if(end<0)throw Error('Missing review boundary');const rows=TOPIC_GROUPS.flatMap(g=>g.topics);let n=0;const result=head.replace(/<div class="demo-card"[^]*?<a class="demo-btn"[^]*?<\/a><\/div>/g,card=>{const row=rows[n++];if(!row)throw Error('Topic catalog has extra cards');return card.replace(/<h3>[^]*?<\/h3>/,()=>`<h3>${row.title}</h3>`).replace(/<p>[^]*?<\/p>/,()=>`<p>${row.description}</p>`).replace(/(<a class="demo-btn"[^>]*href=")[^"]+"/,()=>`<a class="demo-btn" href="./${row.href}"`);});if(n!==rows.length)throw Error('Topic catalog/config count differs');return result+tail;}
