/**
 * site/review.html: mixed review, reference sheet and mastery checklist, built from review-engine.js.
 * Mastery ticks are kept only in this browser's localStorage under STORAGE_KEY; nothing is sent anywhere.
 */
import {ITEMS,TOPICS,MASTERY,PLACEHOLDER} from './review-engine.js';

export const STORAGE_KEY='ENEE-641-mastery-v1';
export function parseTicks(raw){try{const v=JSON.parse(raw??'[]');return new Set(Array.isArray(v)?v.filter(x=>typeof x==='string'):[]);}catch{return new Set();}}
export const serializeTicks=ticks=>JSON.stringify([...ticks].sort());

/** Short summaries that open a topic's reference section, for topics whose items are all checks or traces. */
const W=(title,slug)=>({title:'Wikipedia, "'+title+'"',url:'https://en.wikipedia.org/wiki/'+slug,license:'CC BY-SA 4.0'});
export const REFERENCE_FACTS={
 logic:{body:'p → q ≡ ¬p ∨ q ≡ ¬q → ¬p (contrapositive); the converse q → p and the inverse ¬p → ¬q are equivalent to each other, not to p → q. De Morgan: ¬(p ∧ q) ≡ ¬p ∨ ¬q and ¬(p ∨ q) ≡ ¬p ∧ ¬q. φ is valid exactly when ¬φ is unsatisfiable; every formula has a CNF and a DNF. ¬∀x φ ≡ ∃x ¬φ and ¬∃x φ ≡ ∀x ¬φ; ∃y ∀x P implies ∀x ∃y P, not conversely. f = O(g) ⟺ ∃c>0 ∃n₀≥1 ∀n≥n₀ (0 ≤ f(n) ≤ c·g(n)).',source:{title:'Lehman, Leighton & Meyer, Mathematics for Computer Science (MIT OpenCourseWare 6.042J)',url:'https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/',license:'CC BY-NC-SA 4.0'}},
 relations:{body:'A binary relation on A is a subset R ⊆ A × A; R(a, b) means (a, b) ∈ R. Reflexive: R(a, a) for all a ∈ A. Symmetric: R(a, b) ⇒ R(b, a). Transitive: R(a, b) ∧ R(b, c) ⇒ R(a, c). An equivalence relation has all three, and its classes [a] = {x ∈ A : R(a, x)} partition A. A partial order is reflexive, antisymmetric (R(a, b) ∧ R(b, a) ⇒ a = b) and transitive. f: A → B is one-to-one when f(a) = f(a′) ⇒ a = a′, onto when every b ∈ B is some f(a), and a bijection when both. |A × B| = |A|·|B|; |℘(A)| = 2^|A|.',source:{title:'Lehman, Leighton & Meyer, Mathematics for Computer Science (MIT OpenCourseWare 6.042J)',url:'https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/',license:'CC BY-NC-SA 4.0'}},
 foundations:{body:'f(n) = O(g(n)) when f(n) ≤ c·g(n) for all n ≥ n₀; Ω and Θ are the lower and two-sided versions. For T(n) = aT(n/b) + f(n), compare f(n) with n^(log_b a): if f is polynomially smaller, T = Θ(n^(log_b a)); if f = Θ(n^(log_b a) lg^k n) with k ≥ 0, T = Θ(n^(log_b a) lg^(k+1) n); if f is polynomially larger and a·f(n/b) ≤ c·f(n) for some c < 1, T = Θ(f(n)).',source:W('Master theorem (analysis of algorithms)','Master_theorem_(analysis_of_algorithms)')},
 summations:{body:'Σ_{k=1}^{n} k = n(n+1)/2; Σ k² = n(n+1)(2n+1)/6; Σ_{k=0}^{n} x^k = (x^{n+1} − 1)/(x − 1) for x ≠ 1; for |x| < 1, Σ_{k≥0} x^k = 1/(1 − x) and Σ_{k≥0} k x^k = x/(1 − x)²; H_n = ln n + O(1); Σ (a_k − a_{k−1}) telescopes to a_n − a_0; lg of a product is the sum of the lgs. Ratio bound: if a_{k+1} ≤ r·a_k with a constant r < 1, then Σ_{k≥0} a_k ≤ a_0/(1 − r).',source:{title:'Lehman, Leighton & Meyer, Mathematics for Computer Science (MIT OCW 6.042J)',url:'https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/',license:'CC BY-NC-SA 4.0'}},
 trees:{body:'BST search, insert, delete, successor and predecessor take O(h). Red-black properties: every node is red or black; the root and every NIL are black; a red node has black children; every path from a node to a descendant NIL has the same number of black nodes. Hence h ≤ 2 lg(n + 1). A leaf-oriented 2–3 tree keeps its keys at the leaves and all leaves at one depth; every internal node has 2 or 3 children and stores L, M, R, the largest key in each child’s subtree, so the height in edges is Θ(lg n). Insertion absorbs a new leaf and splits a node with 4 children upward; deletion discards a leaf, then borrows from a sibling or merges upward and removes a root left with one child.',source:W('Red–black tree','Red%E2%80%93black_tree')},
 augmented:{body:'A field that can be computed from a node and its two children (subtree size, largest endpoint) can be kept correct through insertions, deletions and rotations at O(1) extra cost per changed node, so a red-black tree keeps O(lg n) updates. OS-SELECT and OS-RANK use sizes; INTERVAL-SEARCH uses the subtree maximum to choose a side.',source:W('Order statistic tree','Order_statistic_tree')},
 graphs:{body:'BFS and DFS run in O(V + E). BFS finds edge-count distances. DFS intervals [d, f] are nested or disjoint, and v is a descendant of u exactly when v is reachable from u through white vertices when u is discovered. An undirected DFS has only tree and back edges; a digraph is acyclic exactly when DFS finds no back edge. A non-root vertex is an articulation point when some child has low ≥ its d; the root is one when it has two or more DFS children; a tree edge is a bridge when low[child] > d[parent]. A connected graph has an Euler tour when every degree is even and an Euler trail when exactly two are odd.',source:{title:'Jeff Erickson, Algorithms, Chapter 6, Depth-First Search',url:'https://jeffe.cs.illinois.edu/teaching/algorithms/',license:'CC BY 4.0'}},
 amortized:{body:'Aggregate method: bound the total cost of n operations and divide by n. Accounting method: charge each operation an amortized cost and store the excess as credit that never goes negative. Potential method: amortized cost = actual cost + Φ(after) − Φ(before), valid whenever Φ never drops below its starting value.',source:W('Amortized analysis','Amortized_analysis')}
};

const words=k=>k.replace(/([a-z])([A-Z0-9])/g,'$1 $2').toLowerCase();
const flat=v=>v===null||typeof v!=='object';
const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const pad=(lines,indent)=>lines.map(l=>indent+l).join('\n');
/** Plain-text rendering of a computed answer: primitives inline, short lists comma-separated, rows numbered
 *  and aligned, sentence lists one per line, records of plain values on one line each, nested data indented. */
export function formatValue(v,indent='',opts={}){
 if(v===null||v===Infinity)return '∞';
 if(v===-Infinity)return '−∞';
 if(typeof v==='boolean')return v?'yes':'no';
 if(typeof v==='number')return (Number.isInteger(v)?String(v):String(+v.toFixed(3))).replace(/^-/,'−');
 if(typeof v==='string')return v;
 const inner=indent+'  ';
 if(Array.isArray(v)){
  if(!v.length)return '(none)';
  if(v.every(flat)){
   if(v.some(x=>typeof x==='string'&&x.length>24))return '\n'+pad(v.map(x=>'• '+formatValue(x)),inner);
   return v.map(x=>formatValue(x)).join(', ');
  }
  if(v.every(x=>Array.isArray(x)&&x.every(flat))){
   const cells=v.map(r=>r.map(y=>formatValue(y)));
   if(opts.rowFormat)return '\n'+pad(v.map(opts.rowFormat),inner);
   if(!opts.rowLabel)return '\n'+pad(cells.map(r=>r.length?r.join(', '):'—'),inner);
   const w=Math.max(1,...cells.flat().map(c=>c.length)),labels=v.map((_,k)=>String(opts.rowLabel(k))),lw=Math.max(...labels.map(l=>l.length));
   return '\n'+pad(cells.map((r,k)=>labels[k].padStart(lw)+' │ '+(r.length?r.map(c=>c.padStart(w)).join(' '):'—')),inner);
  }
  if(v.every(x=>isRecord(x)&&Object.values(x).every(flat)))return '\n'+pad(v.map(x=>Object.entries(x).map(([k,y])=>words(k)+' '+formatValue(y)).join(', ')),inner);
  return '\n'+v.map((x,k)=>{const s=formatValue(x,inner+' ',opts),lab=opts.itemLabel?opts.itemLabel(k)+':':(k+1)+'.';return inner+lab+(s.startsWith('\n')?(opts.itemLabel?s:' '+s.replace(/^\n\s*/,'')):' '+s);}).join('\n');
 }
 return '\n'+Object.entries(v).map(([k,x])=>{const s=formatValue(x,inner,opts);return inner+words(k)+':'+(s.startsWith('\n')?'':' ')+s;}).join('\n');
}
export function formatAnswer(answer,opts={}){return formatValue(answer,'',opts).replace(/^\n/,'').split('\n').map(l=>l.replace(/^  /,'')).join('\n');}
/** Pick an index at random from `pool`, avoiding `previous` when there is a choice. */
export function pickNext(pool,previous,rng=Math.random){if(!pool.length)return null;const choices=pool.length>1?pool.filter(x=>x!==previous):pool;return choices[Math.floor(rng()*choices.length)];}

const PRACTICE=ITEMS.filter(x=>x.type!=='R');
/** Row labels for answers that are true tables (hash slots; distance matrices on vertices 1–4), and 1-based edge rows. */
export const ANSWER_FORMAT={H1:{rowLabel:k=>k},W4:{rowLabel:k=>k+1,itemLabel:k=>'D('+(k+1)+')'},
 W5:{rowFormat:([u,v,w])=>(u+1)+'→'+(v+1)+' '+formatValue(w)}};
const topicOf=id=>TOPICS.find(t=>t.id===id);
const cite=x=>x.chapter;

export function init(doc=document,store=null){
 const $=id=>doc.getElementById(id),el=(tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const link=(src,cls='')=>{const a=el('a',cls,src.title);a.href=src.url;a.rel='noopener noreferrer';return a;};
 try{store=store??globalThis.localStorage;store.getItem(STORAGE_KEY);}catch{store=null;}
 // 1. Mixed review
 const chosen=new Set(TOPICS.map(t=>t.id)),tally=new Map(TOPICS.map(t=>[t.id,{right:0,tried:0}]));let current=null;
 $('rv-topics').replaceChildren(...TOPICS.map(t=>{const l=el('label','rv-topic');const c=el('input');c.type='checkbox';c.checked=true;c.value=t.id;c.addEventListener('change',()=>{c.checked?chosen.add(t.id):chosen.delete(t.id);});l.append(c,' '+t.title);return l;}));
 const setAll=on=>{for(const c of $('rv-topics').querySelectorAll('input')){c.checked=on;on?chosen.add(c.value):chosen.delete(c.value);}};
 $('rv-all').addEventListener('click',()=>setAll(true));$('rv-none').addEventListener('click',()=>setAll(false));
 function show(item){current=item;$('rv-answer').hidden=true;$('rv-mark').hidden=true;$('rv-show').disabled=!item;
  if(!item){$('rv-meta').textContent='';$('rv-prompt').textContent='Choose at least one topic, then press New problem.';$('rv-links').replaceChildren();return;}
  const t=topicOf(item.topic);$('rv-meta').textContent=item.id+' · '+t.title+' · '+cite(item);$('rv-prompt').textContent=item.prompt;
  $('rv-choices').replaceChildren(...(item.choices??[]).map(c=>el('li','',c)));$('rv-links').replaceChildren();}
 $('rv-new').addEventListener('click',()=>show(pickNext(PRACTICE.filter(x=>chosen.has(x.topic)),current)));
 $('rv-show').addEventListener('click',()=>{if(!current)return;$('rv-solution').textContent=formatAnswer(current.answer,ANSWER_FORMAT[current.id]);$('rv-explain').textContent=current.explain;
  const links=[link(current.source)];const page=current.page??topicOf(current.topic).page;const a=el('a','','Open the lesson');a.href='./'+page;links.push(a);
  $('rv-links').replaceChildren(...links.flatMap((x,i)=>i?[' · ',x]:[x]));$('rv-answer').hidden=false;$('rv-mark').hidden=false;});
 const mark=ok=>{if(!current)return;const s=tally.get(current.topic);s.tried++;if(ok)s.right++;$('rv-mark').hidden=true;drawTally();};
 $('rv-right').addEventListener('click',()=>mark(true));$('rv-wrong').addEventListener('click',()=>mark(false));
 function drawTally(){$('rv-tally').replaceChildren(...TOPICS.filter(t=>tally.get(t.id).tried).map(t=>{const s=tally.get(t.id),r=el('tr');r.append(el('th','',t.title),el('td','',s.right+' of '+s.tried));return r;}));$('rv-tally-none').hidden=TOPICS.some(t=>tally.get(t.id).tried);}
 show(null);drawTally();
 // 2. Reference sheet
 if($('ref-body')) {
 $('ref-body').replaceChildren(...TOPICS.map(t=>{const sec=el('section','ref-topic');sec.id='ref-'+t.id;sec.append(el('h3','',t.title));
  sec.append(el('p','ref-cite',t.chapter));
  const fact=REFERENCE_FACTS[t.id];if(fact){const p=el('p','ref-entry');p.append(fact.body+' ');const s=el('span','ref-src');s.append('(',link(fact.source),', '+fact.source.license+')');p.append(s);sec.append(p);}
  for(const r of ITEMS.filter(x=>x.type==='R'&&x.topic===t.id)){const p=el('p','ref-entry');p.append(el('strong','',r.title+'. '),r.body+' ');const s=el('span','ref-src');s.append('(',cite(r)+'; ',link(r.source),', '+r.source.license+')');p.append(s);sec.append(p);}
  if(PLACEHOLDER.topic===t.id){const p=el('p','ref-entry ref-placeholder');p.append(el('strong','',PLACEHOLDER.title+'. '),PLACEHOLDER.body);sec.append(p);}
  const a=el('a','ref-lesson','Lesson: '+t.title);a.href='./'+t.page;sec.append(a);return sec;}));
 }
 // 3. Mastery checklist
 let boxes=[];
 if($('mastery-list')) {
 const ticks=parseTicks(store?store.getItem(STORAGE_KEY):null);
 $('mastery-list').replaceChildren(...TOPICS.map(t=>{const g=el('fieldset','mastery-group');g.append(el('legend','',t.title));
  for(const m of MASTERY.filter(x=>x.topic===t.id)){const l=el('label','mastery-item'),c=el('input');c.type='checkbox';c.id='can-'+m.id;c.dataset.mastery=m.id;c.checked=ticks.has(m.id);boxes.push(c);l.htmlFor=c.id;l.append(c,' '+m.text);g.append(l);}return g;}));
 const count=()=>{$('mastery-count').textContent=boxes.filter(b=>b.checked).length+' of '+boxes.length+' ticked'+(store?'':' (this browser is not saving ticks)');};
 const save=()=>{if(!store)return;try{store.setItem(STORAGE_KEY,serializeTicks(new Set(boxes.filter(b=>b.checked).map(b=>b.dataset.mastery))));}catch{/* storage full or blocked */}};
 for(const b of boxes)b.addEventListener('change',()=>{save();count();});
 $('mastery-clear').addEventListener('click',()=>{for(const b of boxes)b.checked=false;if(store)try{store.removeItem(STORAGE_KEY);}catch{/* ignore */}count();});
 count();
 }
 $('ref-print')?.addEventListener('click',()=>globalThis.print?.());
 return {practice:PRACTICE.length,topics:TOPICS.length,mastery:boxes.length};
}
