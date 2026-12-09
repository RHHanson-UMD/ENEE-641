import {shell,e} from './navigation.mjs';
import {COURSE} from './lib/course-map.mjs';
import {TOPICS,MASTERY,ITEMS,PLACEHOLDER} from '../site/reviews/review-engine.js';
import {REFERENCE_FACTS} from '../site/reviews/review-page.js';
// Each checklist family attaches once, to the first card of the plan topic whose `review` names it.
export const familyRow=COURSE.familyRow;
export const topicRows=COURSE.PARTS.flatMap(g=>g.topics);
const citation=s=>`<a href="${e(s.url)}">${e(s.title)}</a> (${e(s.license)})`;
const REFERENCE=/<section id="reference">([\s\S]*)<\/section><\/main>/;
const ENTRY=/<article class="reference-topic[^"]*" id="([^"]+)"[^>]*>[\s\S]*?<\/article>/g;
/** The reference sheet is generated, so every entry on it must be a topic row of the plan (a lesson card or an outline
 *  topic), and nothing else may sit in its part sections: otherwise rebuilding would drop it. Lists the problems. */
export function referenceProblems(html,map=COURSE){
 const body=html.match(REFERENCE)?.[1];if(body===undefined)return html?['reference.html: no reference section']:[];
 const ids=new Set(map.PARTS.flatMap(p=>p.topics.map(r=>r.id))),problems=[];
 for(const m of body.matchAll(ENTRY))if(!ids.has(m[1]))problems.push(`reference.html: entry ${m[1]} maps to no plan topic and would be lost`);
 const rest=body.replace(ENTRY,'').replace(/<section id="[a-z0-9-]+"><h2>[^<]*<\/h2>|<\/section>/g,'').trim();
 if(rest)problems.push('reference.html: content outside a plan topic entry would be lost: '+rest.slice(0,120));
 return problems;
}
const outlineReference=r=>`<article class="reference-topic reference-outline" id="${r.id}" data-outline><h3>${r.title}</h3><p>Outline: ${r.description}</p><p>${r.textbook?r.textbook+' ':''}Open source: ${r.sources.map(citation).join('; ')}.</p><p><a href="${r.href}">Open the outline for this topic.</a></p></article>`;
export function studyPages(map=COURSE){
 const families=row=>TOPICS.filter(t=>map.familyRow.get(t.id)?.id===row.id);
 const reference=map.PARTS.map(g=>`<section id="${g.id}"><h2>${g.title}</h2>`+g.topics.map(r=>{
 if(r.status==='outline')return outlineReference(r);
 const facts=families(r).map(t=>`<span id="ref-${t.id}" hidden></span><h4>${e(t.title)}</h4><p>${e(t.chapter)}</p>`+(REFERENCE_FACTS[t.id]?`<p>${e(REFERENCE_FACTS[t.id].body)} ${citation(REFERENCE_FACTS[t.id].source)}</p>`:'')+ITEMS.filter(i=>i.type==='R'&&i.topic===t.id).map(i=>`<p><strong>${e(i.title)}.</strong> ${e(i.body)} (${e(i.chapter)}; ${citation(i.source)})</p>`).join('')+(PLACEHOLDER.topic===t.id?`<p>${e(PLACEHOLDER.title)}. ${e(PLACEHOLDER.body)}</p>`:'')).join('');
 return `<article class="reference-topic" id="${r.id}"><h3>${r.title}</h3>${facts||`<p><a href="${r.href}">Open the lesson for this topic’s definitions and methods.</a></p>`}</article>`;}).join('')+'</section>').join('');
 // Outline topics have no checklist, so a part with only outline topics has no mastery section.
 const used=new Set();const mastery=map.PARTS.filter(g=>g.topics.some(r=>r.status==='lesson')).map(g=>`<section id="${g.id}"><h2>${g.title}</h2>`+g.topics.filter(r=>r.status==='lesson').map(r=>{
 const ids=families(r).map(t=>t.id);const items=MASTERY.filter(m=>ids.includes(m.topic)&&!used.has(m.text));for(const m of items)used.add(m.text);
 return `<fieldset id="${r.id}"><legend>${r.title}</legend>`+items.map(m=>`<label class="mastery-item" for="can-${m.id}"><input type="checkbox" id="can-${m.id}" data-mastery="${m.id}"> ${e(m.text)}</label>`).join('')+(items.length?'':`<p><a href="${r.href}">Return to the lesson to check this topic.</a></p>`)+`</fieldset>`;
 }).join('')+'</section>').join('');
 return {'reference.html':shell('Reference sheet',`<h1>Reference sheet</h1><button type="button" id="ref-print" onclick="window.print()">Print reference sheet</button><section id="reference">${reference}</section>`),
 'mastery.html':shell('Mastery checks',`<h1>Mastery checks</h1><p>Ticks are saved only in this browser on this device. Clear removes them.</p><button id="ref-print" type="button" onclick="window.print()">Print checklist</button><button id="mastery-clear" type="button">Clear</button><p id="mastery-count" role="status"></p><section id="mastery">${mastery}</section>`,'<script type="module" src="reviews/mastery-page.js"></script>')};
}
