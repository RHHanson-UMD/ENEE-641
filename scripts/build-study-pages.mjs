import {shell,e,plain} from './navigation.mjs';
import {TOPIC_GROUPS} from '../site/visualizations/course-sequence.js';
import {TOPICS,MASTERY,ITEMS,PLACEHOLDER} from '../site/reviews/review-engine.js';
import {REFERENCE_FACTS} from '../site/reviews/review-page.js';
export const topicRows=TOPIC_GROUPS.flatMap(g=>g.topics);
// Existing checklist families attach once to the first topic with the matching lesson.
export const familyRow=new Map(TOPICS.map(t=>[t.id,topicRows.find(r=>r.href.split('#')[0]===t.page)??topicRows.find(r=>r.href.includes('foundations.html'))]));
const citation=s=>`<a href="${e(s.url)}">${e(s.title)}</a> (${e(s.license)})`;
export function studyPages(){
 const reference=TOPIC_GROUPS.map(g=>`<section id="${g.id}"><h2>${g.title}</h2>`+g.topics.map(r=>{
 const families=TOPICS.filter(t=>familyRow.get(t.id).id===r.id);const facts=families.map(t=>`<span id="ref-${t.id}" hidden></span><h4>${e(t.title)}</h4><p>${e(t.chapter)}</p>`+(REFERENCE_FACTS[t.id]?`<p>${e(REFERENCE_FACTS[t.id].body)} ${citation(REFERENCE_FACTS[t.id].source)}</p>`:'')+ITEMS.filter(i=>i.type==='R'&&i.topic===t.id).map(i=>`<p><strong>${e(i.title)}.</strong> ${e(i.body)} (${e(i.chapter)}; ${citation(i.source)})</p>`).join('')+(PLACEHOLDER.topic===t.id?`<p>${e(PLACEHOLDER.title)}. ${e(PLACEHOLDER.body)}</p>`:'')).join('');
 return `<article class="reference-topic" id="${r.id}"><h3>${r.title}</h3>${facts||`<p><a href="${r.href}">Open the lesson for this topic’s definitions and methods.</a></p>`}</article>`;}).join('')+'</section>').join('');
 const used=new Set();const mastery=TOPIC_GROUPS.map(g=>`<section id="${g.id}"><h2>${g.title}</h2>`+g.topics.map(r=>{
 const families=TOPICS.filter(t=>familyRow.get(t.id).id===r.id).map(t=>t.id);const items=MASTERY.filter(m=>families.includes(m.topic)&&!used.has(m.text));for(const m of items)used.add(m.text);
 return `<fieldset id="${r.id}"><legend>${r.title}</legend>`+items.map(m=>`<label class="mastery-item" for="can-${m.id}"><input type="checkbox" id="can-${m.id}" data-mastery="${m.id}"> ${e(m.text)}</label>`).join('')+(items.length?'':`<p><a href="${r.href}">Return to the lesson to check this topic.</a></p>`)+`</fieldset>`;
 }).join('')+'</section>').join('');
 return {'reference.html':shell('Reference sheet',`<h1>Reference sheet</h1><button type="button" id="ref-print" onclick="window.print()">Print reference sheet</button><section id="reference">${reference}</section>`),
 'mastery.html':shell('Mastery checks',`<h1>Mastery checks</h1><p>Ticks are saved only in this browser on this device. Clear removes them.</p><button id="ref-print" type="button" onclick="window.print()">Print checklist</button><button id="mastery-clear" type="button">Clear</button><p id="mastery-count" role="status"></p><section id="mastery">${mastery}</section>`,'<script type="module" src="reviews/mastery-page.js"></script>')};
}
