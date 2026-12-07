// site/visualizations/logic-engine.js and logic.html. Expected values come from direct JavaScript evaluation and
// from a small first-order evaluator written here, not from the engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../site/visualizations/logic-engine.js';

const ROWS=Array.from({length:8},(_,k)=>({p:!(k&4),q:!(k&2),r:!(k&1)}));
const imp=(a,b)=>!a||b;
/** Independent propositional evaluator over the engine's tree shape. */
function ev(n,e){switch(n.op){case 'var':return e[n.name];case 'const':return n.value;case 'not':return !ev(n.a,e);case 'and':return ev(n.a,e)&&ev(n.b,e);case 'or':return ev(n.a,e)||ev(n.b,e);case 'implies':return imp(ev(n.a,e),ev(n.b,e));case 'iff':return ev(n.a,e)===ev(n.b,e);}throw Error(n.op);}
/** Independent first-order evaluator for formulas built from predicates, connectives and unbounded quantifiers. */
function fo(n,I,D,e={}){switch(n.op){case 'pred':return I[n.name](...n.args.map(a=>e[a]));case 'not':return !fo(n.a,I,D,e);case 'and':return fo(n.a,I,D,e)&&fo(n.b,I,D,e);case 'or':return fo(n.a,I,D,e)||fo(n.b,I,D,e);case 'implies':return imp(fo(n.a,I,D,e),fo(n.b,I,D,e));case 'iff':return fo(n.a,I,D,e)===fo(n.b,I,D,e);case 'forall':return D.every(d=>fo(n.body,I,D,{...e,[n.v]:d}));case 'exists':return D.some(d=>fo(n.body,I,D,{...e,[n.v]:d}));}throw Error(n.op);}
/** Every interpretation of P(x), Q(x, y), R(y) on a domain of the given size. */
function* interpretations(size){const D=[...Array(size).keys()],bits=size+size*size+size;for(let m=0;m<2**bits;m++){const b=i=>!!((m>>i)&1);yield {D,I:{P:x=>b(x),Q:(x,y)=>b(size+x*size+y),R:y=>b(size+size*size+y)}};}}
const sameFO=(f,g,sizes=[1,2,3])=>sizes.every(s=>{for(const {D,I} of interpretations(s))if(fo(f,I,D)!==fo(g,I,D))return false;return true;});

test('parser: precedence, grouping, typed forms and errors with positions',()=>{
 assert.equal(E.format(E.parse('p | q & r')),'p ∨ (q ∧ r)');
 assert.equal(E.format(E.parse('p -> q -> r')),'p → (q → r)','→ groups to the right');
 assert.equal(E.format(E.parse('p <-> q <-> r')),'(p ↔ q) ↔ r','↔ groups to the left');
 assert.equal(E.format(E.parse('~p & q -> r <-> p')),'((¬p ∧ q) → r) ↔ p');
 assert.equal(E.format(E.parse('not p and q or T')),'(¬p ∧ q) ∨ ⊤');
 assert.equal(E.format(E.parse('!(p&&q)||0')),'¬(p ∧ q) ∨ ⊥');
 for(const [bad,re] of [['','Type a formula'],['p ∧','ends too early'],['(p ∨ q','closing'],['p q','position 3'],['x → p','Unknown name “x” at position 1'],['p $ q','position 3'],['alert(1)','Unknown name'],['constructor','Unknown name']])assert.throws(()=>E.parse(bad),new RegExp(re),bad);
 assert.throws(()=>E.parse('p ∧ '.repeat(50)+'p'),/longer than/);
 const src=readFileSync(new URL('../site/visualizations/logic-engine.js',import.meta.url),'utf8');
 assert.doesNotMatch(src,/\beval\(|new Function|Function\(/,'the parser never runs text as code');
});

test('truth tables and classification of the presets match direct evaluation',()=>{
 const want={mux:e=>(e.p&&e.q)||(!e.p&&e.r),agree:e=>e.p===e.q||e.q===e.r||e.p===e.r,clash:e=>imp(e.p,e.q)&&imp(e.q,!e.r)&&e.p&&e.r,guard:e=>imp((e.p||e.q)&&!(e.p&&e.r),e.q||!e.r),nested:e=>imp(imp(e.p,e.q),imp(!e.q,e.r))};
 const kinds={mux:['contingent',4],agree:['tautology',8],clash:['contradiction',0],guard:['tautology',8],nested:['contingent',7]};
 assert.deepEqual(E.FORMULA_PRESETS.map(p=>p.id),Object.keys(want));
 for(const p of E.FORMULA_PRESETS){
  const a=E.analyze(p.text);
  assert.deepEqual(a.table.vars,['p','q','r']);
  assert.deepEqual(a.table.rows.map(r=>r.env),ROWS,'rows list T before F, p slowest');
  assert.deepEqual(a.table.rows.map(r=>r.value),ROWS.map(want[p.id]),p.id);
  assert.deepEqual([a.classification.kind,a.classification.trueRows],kinds[p.id],p.id);
  assert.equal(a.classification.valid,kinds[p.id][1]===8);assert.equal(a.classification.satisfiable,kinds[p.id][1]>0);
 }
 assert.equal(E.DEFAULT_FORMULA.id,'mux');
});

test('canonical DNF and CNF: one term per true row, one clause per false row, each equivalent to the formula',()=>{
 const lit=(l,e)=>e[l.v]===l.pos;
 for(let seed=1;seed<=150;seed++){
  const f=E.randomFormula(E.rng(seed),3),t=E.truthTable(f,['p','q','r']),dnf=E.canonicalDNF(t),cnf=E.canonicalCNF(t);
  const truth=ROWS.map(e=>ev(f,e));
  assert.equal(dnf.terms.length,truth.filter(Boolean).length);assert.equal(cnf.clauses.length,truth.filter(x=>!x).length);
  ROWS.forEach((e,i)=>{assert.equal(dnf.terms.some(t=>t.every(l=>lit(l,e))),truth[i]);assert.equal(cnf.clauses.every(c=>c.some(l=>lit(l,e))),truth[i]);});
  if(truth.every(Boolean))assert.equal(cnf.text,'⊤');if(!truth.some(Boolean))assert.equal(dnf.text,'⊥');
 }
 assert.equal(E.canonicalDNF(E.truthTable(E.parse('p ∧ ¬q'))).text,'p ∧ ¬q');
 assert.equal(E.canonicalCNF(E.truthTable(E.parse('p ∨ q'))).text,'p ∨ q');
});

test('CNF by rewriting: every stage is equivalent to the input and the result is a CNF',()=>{
 const isLit=n=>n.op==='var'||(n.op==='not'&&n.a.op==='var')||n.op==='const';
 for(let seed=1;seed<=300;seed++){
  const f=E.randomFormula(E.rng(seed*7+3),3),{steps,clauses}=E.cnfSteps(f);
  for(const s of steps){const g=E.parse(s.formula,{maxLength:1e5,maxNodes:1e5});assert.ok(ROWS.every(e=>ev(g,e)===ev(f,e)),seed+': '+s.rule+': '+s.formula);}
  assert.ok(ROWS.every(e=>clauses.every(c=>c.some(l=>e[l.v]===l.pos))===ev(f,e)),'clauses '+seed);
  for(const c of clauses){assert.ok(c.every(l=>l.v&&typeof l.pos==='boolean'));assert.equal(new Set(c.map(l=>l.v)).size,c.length,'no repeated or complementary literals');}
  const last=E.parse(steps.at(-1).formula,{maxLength:1e5,maxNodes:1e5}),walk=n=>n.op==='and'?walk(n.a)&&walk(n.b):n.op==='or'?orOk(n):isLit(n),orOk=n=>n.op==='or'?orOk(n.a)&&orOk(n.b):isLit(n);
  assert.ok(walk(last),'result is an AND of ORs of literals: '+steps.at(-1).formula);
 }
 assert.equal(E.cnfSteps(E.parse('(p ↔ q) → r')).text,'(p ∨ q ∨ r) ∧ (¬p ∨ ¬q ∨ r)');
 assert.equal(E.cnfSteps(E.parse(E.DEFAULT_FORMULA.text)).text,'(p ∨ r) ∧ (¬p ∨ q) ∧ (q ∨ r)');
 assert.equal(E.cnfSteps(E.parse('(p ↔ q) ∨ (q ↔ r) ∨ (p ↔ r)')).text,'⊤');
 assert.equal(E.cnfSteps(E.parse('p ∧ ¬p')).text,'p ∧ ¬p','CNF keeps an unsatisfiable formula: rewriting does not decide satisfiability');
 assert.throws(()=>E.cnfSteps(E.parse(Array.from({length:9},()=>'(p ∧ q)').join(' ∨ '))),/more than 256 clauses/);
});

test('negation stepper: presets end at the hand-derived negations, one rule per step',()=>{
 const final={sorted:'∃i ∃j (i < j ∧ A[i] > A[j])',bigo:'∀c>0 ∀n₀≥1 ∃n≥n₀ (f(n) < 0 ∨ f(n) > c·g(n))',search:'∃k<i (B[k] = x)',collision:'∃a ∃b (h(a) = h(b) ∧ a ≠ b)',exits:'∃u (u ≠ t ∧ ∀v ¬E(u, v))'};
 const counts={sorted:4,bigo:6,search:2,collision:4,exits:4};
 assert.deepEqual(E.NEGATION_PRESETS.map(p=>p.id),Object.keys(final));
 for(const p of E.NEGATION_PRESETS){
  const s=E.negationSteps(p.f);
  assert.equal(s[0].formula,'¬'+E.format(p.f));assert.equal(s.at(-1).formula,final[p.id],p.id);assert.equal(s.length-1,counts[p.id],p.id);
  assert.ok(E.isNNF(s.at(-1).node));assert.ok(s.slice(0,-1).every(x=>!E.isNNF(x.node)),p.id+': no step after NNF');
 }
 assert.equal(E.negationSteps(E.DEFAULT_NEGATION.f).length,5);
 // Complemented comparisons are complements on the integers.
 for(const [r,n] of Object.entries(E.REL_NEG))for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const v={'<':a<b,'≤':a<=b,'>':a>b,'≥':a>=b,'=':a===b,'≠':a!==b};assert.equal(v[n],!v[r],`${a} ${r} ${b}`);assert.equal(v[E.REL_SWAP[r]],({'<':b<a,'≤':b<=a,'>':b>a,'≥':b>=a,'=':a===b,'≠':a!==b})[r]);}
});

test('negation stepper: every step is equivalent to ¬φ under every interpretation (domains of size 1 to 3)',()=>{
 const P=x=>E.pred('P',x),Q=(x,y)=>E.pred('Q',x,y),R=y=>E.pred('R',y);
 const forms=[E.forall('x',E.exists('y',E.implies(P('x'),Q('x','y')))),E.exists('x',E.and(P('x'),E.forall('y',E.or(Q('x','y'),E.not(R('y')))))),
  E.forall('y',E.iff(R('y'),E.exists('x',Q('x','y')))),E.not(E.exists('x',E.forall('y',E.and(Q('x','y'),E.not(P('x'))))))];
 for(const f of forms){const neg=E.not(f);for(const s of E.negationSteps(f))assert.ok(sameFO(s.node,neg),E.format(f)+' → '+s.formula);}
});

test('quantifier order: presets match brute force, and ∃y∀x always implies ∀x∃y',()=>{
 const fns={shift:(x,y,n)=>y===(x+2)%n,parity:(x,y)=>(x+y)%2===0,bits:(x,y)=>(x&y)===0,square:(x,y,n)=>(y*y)%n===x};
 assert.deepEqual(E.QUANT_PRESETS.map(p=>p.id),Object.keys(fns));
 for(const p of E.QUANT_PRESETS)for(let n=2;n<=6;n++){
  const D=[...Array(n).keys()],{grid}=E.quantifierGrid(p.id,n),o=E.quantifierOrder(grid);
  assert.deepEqual(grid,D.map(x=>D.map(y=>fns[p.id](x,y,n))));
  assert.equal(o.forallExists.value,D.every(x=>D.some(y=>fns[p.id](x,y,n))));
  assert.equal(o.existsForall.value,D.some(y=>D.every(x=>fns[p.id](x,y,n))));
  o.forallExists.witnesses.forEach((y,x)=>assert.equal(y,D.find(y=>fns[p.id](x,y,n))??null));
 }
 assert.deepEqual(E.quantifierOrder(E.quantifierGrid('shift',5).grid).forallExists.witnesses,[2,3,4,0,1]);
 assert.equal(E.quantifierOrder(E.quantifierGrid('square',5).grid).forallExists.counterexample,2);
 assert.equal(E.quantifierOrder(E.quantifierGrid('bits',5).grid).existsForall.witness,0);
 const r=E.rng(11);
 for(let t=0;t<500;t++){const n=1+Math.floor(r()*4),g=Array.from({length:n},()=>Array.from({length:n},()=>r()<0.5)),o=E.quantifierOrder(g);assert.ok(!o.existsForall.value||o.forallExists.value);}
 assert.equal(E.DEFAULT_QUANT.preset,'shift');assert.equal(E.DEFAULT_QUANT.n,5);
 for(const bad of [1,7,2.5,NaN])assert.throws(()=>E.quantifierGrid('shift',bad));assert.throws(()=>E.quantifierGrid('nope',3));
});

test('practice: every generated answer agrees with an independent check',()=>{
 const seen=new Set();
 for(const kind of E.PRACTICE_KINDS)for(let seed=1;seed<=120;seed++){
  const q=E.makeQuestion(kind,seed);seen.add(q.kind+':'+q.prompt);
  assert.equal(q.kind,kind);assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.choices.length);
  assert.equal(new Set(q.choices).size,q.choices.length,'distinct choices');
  if(kind==='value')assert.equal(q.answer,ev(E.parse(q.formula),q.env)?0:1,q.prompt);
  if(kind==='equivalence'){const f=E.parse(q.left),g=E.parse(q.right);assert.equal(q.answer,ROWS.every(e=>ev(f,e)===ev(g,e))?0:1,q.prompt);}
  if(kind==='negation'){const neg=E.not(q.statementNode);q.choiceNodes.forEach((c,i)=>assert.equal(sameFO(c,neg,i===q.answer?[1,2,3]:[1,2]),i===q.answer,q.prompt+' / '+q.choices[i]));}
  if(kind==='order'){const g=q.grid,D=[...g.keys()],fe=D.every(x=>D.some(y=>g[x][y])),ef=D.some(y=>D.every(x=>g[x][y]));assert.equal(q.answer,fe?(ef?0:1):(ef?2:3));assert.notEqual(q.answer,2);
   const m=q.prompt.match(/“\(x ([+·]) y\) mod (\d) = (\d)”/);if(m){const [,op,n,a]=m;assert.deepEqual(g,D.map(x=>D.map(y=>(op==='+'?x+y:x*y)%Number(n)===Number(a))));}}
 }
 assert.ok(seen.size>200,'questions vary with the seed: '+seen.size);
 assert.deepEqual(E.makeQuestion('mixed',5),E.makeQuestion('mixed',5),'a seed always gives the same question');
 const q=E.makeQuestion('value',3);
 assert.equal(E.grade(q,q.answer).correct,true);assert.equal(E.grade(q,1-q.answer).correct,false);assert.match(E.grade(q,1-q.answer).message,/answer is/);
 assert.match(E.grade(q,-1).message,/Choose one/);assert.throws(()=>E.makeQuestion('nope',1));
});

test('syntax-tree layout: one node per sub-formula, parents above and between their children',()=>{
 const f=E.parse('(p ∧ q) ∨ ¬r'),L=E.treeLayout(f,{p:true,q:false,r:false});
 assert.deepEqual(L.nodes.map(n=>n.label),['∨','∧','p','q','¬','r']);assert.equal(L.edges.length,5);assert.equal(L.width,3);assert.equal(L.depth,3);
 assert.deepEqual(L.nodes.map(n=>n.value),[true,false,true,false,true,false]);
 for(const [a,b] of L.edges)assert.equal(L.nodes[b].depth,L.nodes[a].depth+1);
 assert.equal(L.nodes[0].x,(L.nodes[1].x+L.nodes[4].x)/2);
});

// ---------- page ----------
const html=readFileSync(new URL('../site/visualizations/logic.html',import.meta.url),'utf8');
const main=html.slice(html.indexOf('<main'),html.indexOf('</main>'));
const text=main.replace(/<script[\s\S]*?<\/script>/g,'').replace(/<[^>]+>/g,' ').replace(/&[a-z]+;/g,' ');

test('page: sections, controls with labels, status lines and figures with titles',()=>{
 assert.match(html,/<main id="main" class="lab" data-basis="syllabus-open-sources">/);
 for(const id of ['propositional','evaluator','normal-forms','predicates','negation','asymptotic','proofs','misconceptions','practice','sources','conventions'])assert.equal(html.split(`id="${id}"`).length,2,id);
 for(const m of main.matchAll(/<(input|select)\b[^>]*\bid="([^"]+)"/g))assert.match(main,new RegExp(`<label for="${m[2]}"`),m[2]+' has a label');
 for(const id of ['fx-status','qx-legend','ng-rule','pr-status'])assert.match(main,new RegExp(`id="${id}" role="status"|role="status"[^>]*id="${id}"`),id);
 for(const id of ['fx-tree','qx-grid'])assert.match(main,new RegExp(`<svg id="${id}" role="img" aria-labelledby="${id}-title"[^>]*><title id="${id}-title">`),id);
 for(const id of ['fx-reset','qx-reset','ng-reset','pr-reset'])assert.match(main,new RegExp(`<div class="actions">[^]*?id="${id}"`),id+' sits in an actions row');
 assert.doesNotMatch(main,/<div class="controls">(?:(?!<\/div><\/div>)[^])*<button/,'no buttons inside a controls row');
});

test('page: defaults and preset lists match the engine',()=>{
 const opts=id=>[...main.match(new RegExp(`<select id="${id}">([^]*?)</select>`))[1].matchAll(/<option value="([^"]+)"( selected)?>([^<]*)</g)].map(m=>({value:m[1],selected:!!m[2],label:m[3].replace(/&amp;/g,'&')}));
 assert.deepEqual(opts('fx-preset').map(o=>[o.value,o.label]),E.FORMULA_PRESETS.map(p=>[p.id,p.label]));
 assert.equal(opts('fx-preset').find(o=>o.selected).value,E.DEFAULT_FORMULA.id);
 assert.match(main,new RegExp(`<input id="fx-input" type="text" value="${E.DEFAULT_FORMULA.text.replace(/[()]/g,'\\$&')}"`));
 assert.deepEqual(opts('qx-preset').map(o=>[o.value,o.label]),E.QUANT_PRESETS.map(p=>[p.id,p.label]));
 assert.equal(opts('qx-preset').find(o=>o.selected).value,E.DEFAULT_QUANT.preset);assert.equal(opts('qx-n').find(o=>o.selected).value,String(E.DEFAULT_QUANT.n));
 assert.deepEqual(opts('ng-preset').map(o=>[o.value,o.label]),E.NEGATION_PRESETS.map(p=>[p.id,p.label]));
 assert.equal(opts('ng-preset').find(o=>o.selected).value,E.DEFAULT_NEGATION.id);
 assert.deepEqual(opts('pr-kind').map(o=>o.value),['mixed',...E.PRACTICE_KINDS]);
 // The static connective table agrees with the engine.
 const rows=[...main.match(/<table class="tt" id="connectives">[^]*?<tbody>([^]*?)<\/tbody>/)[1].matchAll(/<tr>([^]*?)<\/tr>/g)].map(r=>[...r[1].matchAll(/<td>([TF])<\/td>/g)].map(c=>c[1]));
 const forms=['¬p','p ∧ q','p ∨ q','p → q','p ↔ q'].map(E.parse);
 assert.deepEqual(rows,E.assignments(['p','q']).map(e=>[e.p,e.q,...forms.map(f=>E.evaluate(f,e))].map(b=>b?'T':'F')));
});

test('page: links to the reduction map, the foundations page, open sources and Math Concepts',()=>{
 for(const href of ['./reductions-map.html#circuit-sat','./reductions-map.html#sat-3cnf','./foundations.html#asymptotics','./foundations.html#merge'])assert.ok(main.includes(`href="${href}"`),href);
 for(const [page,id] of [['reductions-map','circuit-sat'],['reductions-map','sat-3cnf'],['foundations','asymptotics'],['foundations','merge']])assert.ok(readFileSync(new URL(`../site/visualizations/${page}.html`,import.meta.url),'utf8').includes(`id="${id}"`),page+'#'+id);
 for(const url of ['https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/','https://rhhanson-umd.github.io/math/boolean-logic/','https://rhhanson-umd.github.io/math/predicate-logic-quantifiers/'])assert.ok(main.includes(`href="${url}"`),url);
 assert.match(text,/forall x: Calgary/);assert.match(text,/CC BY 4\.0/);assert.match(text,/Free references/);
 assert.match(text,/CLRS 3e Ch\. 3/);assert.match(text,/§34\.4/);
});

test('page: neutral wording and original-work statement',()=>{
 assert.doesNotMatch(text,/\b(lectures?|homework|HW|exams?|recitation|slides?|transcripts?|instructor|professor|syllabus)\b|in class|the course/i);
 assert.match(text,/Original illustration/);assert.match(text,/Independent practice/);
});
