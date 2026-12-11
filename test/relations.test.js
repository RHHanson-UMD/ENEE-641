// site/visualizations/relations-engine.js and sets-relations-functions.html. Expected values come from oracles
// written here without the engine: each property is checked straight from its quantified definition over a pair
// list, classes come from grouping by a key, and function properties from counting outputs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../site/visualizations/relations-engine.js';

// ---------- independent oracles ----------
const key=(a,b)=>JSON.stringify([a,b]);
const oracle=(A,pairs)=>{
 const S=new Set(pairs.map(([a,b])=>key(a,b))),R=(a,b)=>S.has(key(a,b));
 const reflexive=A.every(a=>R(a,a));
 const symmetric=A.every(a=>A.every(b=>!R(a,b)||R(b,a)));
 const antisymmetric=A.every(a=>A.every(b=>!(R(a,b)&&R(b,a))||a===b));
 const transitive=A.every(a=>A.every(b=>A.every(c=>!(R(a,b)&&R(b,c))||R(a,c))));
 return {reflexive,symmetric,antisymmetric,transitive};
};
const pairsOf=(A,pred)=>A.flatMap(a=>A.filter(b=>pred(a,b)).map(b=>[a,b]));
const props=p=>({reflexive:p.reflexive.holds,symmetric:p.symmetric.holds,antisymmetric:p.antisymmetric.holds,transitive:p.transitive.holds});
const range=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
const L=['a','b','c','d'];
const parse=s=>s.split(' ').filter(Boolean).map(t=>[t[0],t[1]]);

test('the table examples: mod 3 is an equivalence, divides fails only symmetry, |a − b| ≤ 1 fails only transitivity',()=>{
 const want={mod3:[true,true,true],divides:[true,false,true],near:[true,true,false],less:[false,false,true],empty:[false,true,true]};
 const sets={mod3:range(0,8),divides:[1,2,3,4,6,12],near:[1,2,3,4],less:[1,2,3,4],empty:[1,2,3]};
 const preds={mod3:(a,b)=>(((a-b)%3)+3)%3===0,divides:(a,b)=>Number.isInteger(b/a),near:(a,b)=>a-b<=1&&b-a<=1,less:(a,b)=>a<b,empty:()=>false};
 assert.deepEqual(E.TABLE_EXAMPLES.map(x=>x.id),Object.keys(want));
 for(const ex of E.TABLE_EXAMPLES){
  assert.deepEqual(ex.set,sets[ex.id],ex.id);
  const o=oracle(ex.set,pairsOf(ex.set,preds[ex.id]));
  assert.deepEqual([o.reflexive,o.symmetric,o.transitive],want[ex.id],ex.id+' oracle');
  const row=E.tableRow(ex);assert.deepEqual(props(row),o,ex.id+' engine');
 }
 // The reported counterexamples really are counterexamples.
 const row=id=>E.tableRow(E.TABLE_EXAMPLES.find(x=>x.id===id));
 assert.deepEqual(row('divides').symmetric.pair,[1,2]);assert.equal(2%1,0);assert.notEqual(1%2,0);
 assert.deepEqual(row('near').transitive.triple,[1,2,3]);
 assert.deepEqual(row('less').reflexive.missing,[1,1]);assert.deepEqual(row('less').symmetric.pair,[1,2]);
 assert.deepEqual(row('empty').reflexive.missing,[1,1]);
});

test('class count: congruence mod 3 on {0, …, 8} has 3 classes of 3, matching grouping by remainder',()=>{
 const A=range(0,8),R=E.relationFrom(A,(a,b)=>(a-b)%3===0);
 const groups=new Map();for(const a of A){const r=a%3;groups.set(r,[...(groups.get(r)??[]),a]);}
 assert.deepEqual(E.equivalenceClasses(A,R),[...groups.values()]);
 assert.equal(E.equivalenceClasses(A,R).length,3);
 assert.equal(R.length,27,'9 elements, each related to the 3 in its class');
 assert.throws(()=>E.equivalenceClasses([1,2,3,4],E.relationFrom([1,2,3,4],(a,b)=>Math.abs(a-b)<=1)),/not an equivalence/);
 // Without transitivity the sets [a] overlap without being equal.
 const near=E.relatedSets([1,2,3,4],E.relationFrom([1,2,3,4],(a,b)=>Math.abs(a-b)<=1));
 assert.deepEqual(near.find(s=>s.of===2).members,[1,2,3]);assert.deepEqual(near.find(s=>s.of===3).members,[2,3,4]);
});

test('engine properties agree with the definitions on every relation over a 3-element set (all 512)',()=>{
 const A=[0,1,2],cells=A.flatMap(a=>A.map(b=>[a,b]));
 let equivalences=0,partialOrders=0;
 for(let m=0;m<1<<9;m++){
  const R=cells.filter((_,i)=>m>>i&1),o=oracle(A,R);
  assert.deepEqual(props(E.properties(A,R)),o,String(m));
  if(o.reflexive&&o.symmetric&&o.transitive){equivalences++;
   // The classes partition A, and two elements share a class exactly when they are related.
   const cl=E.equivalenceClasses(A,R);assert.deepEqual(cl.flat().sort(),A);
   for(const a of A)for(const b of A)assert.equal(cl.some(c=>c.includes(a)&&c.includes(b)),R.some(([x,y])=>x===a&&y===b));
  }
  if(o.reflexive&&o.antisymmetric&&o.transitive)partialOrders++;
  assert.equal(E.isPartialOrder(A,R),o.reflexive&&o.antisymmetric&&o.transitive);
 }
 assert.equal(equivalences,5,'the Bell number B3: partitions of a 3-element set');
 assert.equal(partialOrders,19,'labelled partial orders on 3 elements');
 assert.equal(E.relationCount(4),65536);assert.equal(E.relationCount(3),512);
});

test('the three properties are independent: all eight combinations occur on four elements',()=>{
 const examples=['ab bc','aa bb cc dd ab bc','ab ba','ab ac bc','aa bb cc dd ab ba bc cb','aa bb cc dd ab ac ad bc bd cd','','aa bb cc dd ac ca bd db'];
 const combos=new Set(examples.map(s=>{const o=oracle(L,parse(s));assert.deepEqual(props(E.properties(L,parse(s))),o,s);return `${o.reflexive}${o.symmetric}${o.transitive}`;}));
 assert.equal(combos.size,8);
});

test('explorer: presets and seeded toggles give the readouts an independent check expects',()=>{
 const text=pairs=>{
  const o=oracle(L,pairs),S=new Set(pairs.map(([a,b])=>a+b));
  const firstMissing=L.find(a=>!S.has(a+a));
  let sym=null;for(const a of L)for(const b of L)if(!sym&&S.has(a+b)&&!S.has(b+a))sym=[a,b];
  let tri=null;for(const a of L)for(const b of L)for(const c of L)if(!tri&&S.has(a+b)&&S.has(b+c)&&!S.has(a+c))tri=[a,b,c];
  const fails=[!o.reflexive&&'reflexive',!o.symmetric&&'symmetric',!o.transitive&&'transitive'].filter(Boolean);
  // Classes by repeatedly taking the first unplaced element and everything it relates to.
  let eq;if(!fails.length){const left=[...L],cl=[];while(left.length){const a=left[0],c=L.filter(x=>S.has(a+x));cl.push(c);for(const x of c)left.splice(left.indexOf(x),1);}
   eq=`yes, ${cl.length} class${cl.length>1?'es':''}: `+cl.map(c=>`{${c.join(', ')}}`).join(', ');}
  else eq='no: not '+fails.join(', not ');
  return {count:`${S.size} of 16 pairs`,reflexive:o.reflexive?'yes':`no: (${firstMissing}, ${firstMissing}) is missing`,
   symmetric:o.symmetric?'yes':`no: (${sym[0]}, ${sym[1]}) is in R but (${sym[1]}, ${sym[0]}) is not`,
   transitive:o.transitive?'yes':`no: (${tri[0]}, ${tri[1]}) and (${tri[1]}, ${tri[2]}) are in R but (${tri[0]}, ${tri[2]}) is not`,equivalence:eq};
 };
 const pick=d=>({count:d.count,reflexive:d.reflexive,symmetric:d.symmetric,transitive:d.transitive,equivalence:d.equivalence});
 assert.deepEqual(E.GRID_SET,L);
 assert.deepEqual(E.GRID_PRESETS.map(p=>p.id),['default','two-classes','chain','empty','all']);
 for(const p of E.GRID_PRESETS)assert.deepEqual(pick(E.describe(p.pairs)),text(p.pairs),p.id);
 // The default: reflexive and symmetric, not transitive; adding (a, c) and (c, a) makes an equivalence with 2 classes.
 const def=E.describe(E.DEFAULT_GRID.pairs);
 assert.equal(def.transitive,'no: (a, b) and (b, c) are in R but (a, c) is not');assert.equal(def.equivalence,'no: not transitive');
 let R=E.toggle(E.toggle(E.DEFAULT_GRID.pairs,'a','c'),'c','a');
 assert.equal(E.describe(R).equivalence,'yes, 2 classes: {a, b, c}, {d}');
 // A seeded sequence of toggles, each readout checked against the oracle; toggling twice restores the relation.
 let seed=641;const next=()=>(seed=(seed*1103515245+12345)%2147483648);
 R=[...E.DEFAULT_GRID.pairs];let S=new Set(R.map(([a,b])=>a+b));
 for(let k=0;k<200;k++){
  const x=L[next()%4],y=L[next()%4];R=E.toggle(R,x,y);
  if(S.has(x+y))S.delete(x+y);else S.add(x+y);
  assert.deepEqual(new Set(R.map(([a,b])=>a+b)),S,'toggle '+k);
  assert.deepEqual(pick(E.describe(R)),text([...S].map(s=>[s[0],s[1]])),'toggle '+k);
 }
 const flat=R=>R.map(([a,b])=>a+b).sort();assert.deepEqual(flat(E.toggle(E.toggle(E.DEFAULT_GRID.pairs,'d','a'),'d','a')),flat(E.DEFAULT_GRID.pairs));
 assert.equal(E.describe([]).pairs,'R = ∅');
 assert.throws(()=>E.properties(L,[['a','z']]),/outside/);
});

test('functions: one-to-one and onto by counting outputs',()=>{
 const check=(A,B,f)=>{const out=A.map(f),inj=new Set(out).size===A.length,sur=B.every(b=>out.includes(b));
  const r=E.functionProperties(A,B,Object.fromEntries(A.map(a=>[a,f(a)])));
  assert.deepEqual([r.injective,r.surjective,r.bijective],[inj,sur,inj&&sur]);return [inj,sur];};
 assert.deepEqual(check(range(0,5),[0,1,2],x=>x%3),[false,true]);
 assert.deepEqual(check([0,1,2,3],range(0,7),x=>2*x),[true,false]);
 assert.deepEqual(check(range(0,4),range(0,4),x=>(2*x)%5),[true,true]);
 assert.deepEqual(range(0,4).map(x=>(2*x)%5),[0,2,4,1,3]);
 assert.deepEqual(check(range(0,6),range(0,6),x=>(3*x)%7),[true,true]);
 assert.deepEqual(range(0,6).map(x=>(3*x)%7),[0,3,6,2,5,1,4]);
 assert.throws(()=>E.functionProperties([0],[1],{0:2}),/codomain/);
});

test('sets: the worked example and the counting rules',()=>{
 const U=range(1,10),A=U.filter(x=>x%2===0),B=U.filter(x=>x%3===0);
 assert.deepEqual(E.intersection(A,B),[6]);assert.deepEqual(E.difference(A,B),[2,4,8,10]);
 assert.equal(E.union(A,B).length,7);assert.equal(A.length+B.length-E.intersection(A,B).length,new Set([...A,...B]).size);
 const comp=X=>U.filter(x=>!X.includes(x));
 assert.deepEqual(comp(E.union(A,B)),[1,5,7]);assert.deepEqual(comp(E.union(A,B)),E.intersection(comp(A),comp(B)));
 assert.deepEqual(comp(E.intersection(A,B)),E.union(comp(A),comp(B)).sort((x,y)=>x-y));
 assert.equal(E.product([1,2,3],['x','y']).length,6);assert.equal(E.powerSetSize([1,2,3,4]),16);
});

// ---------- page ----------
const html=readFileSync(new URL('../site/visualizations/sets-relations-functions.html',import.meta.url),'utf8');
const main=html.slice(html.indexOf('<main'),html.indexOf('</main>'));
const text=main.replace(/<script[\s\S]*?<\/script>/g,'').replace(/<[^>]+>/g,' ').replace(/&lt;/g,'<').replace(/&[a-z]+;/g,' ').replace(/\s+/g,' ');

test('page: the property table agrees with the independent check, row by row',()=>{
 const rows=[...main.match(/<table class="tt" id="property-table">[^]*?<tbody>([^]*?)<\/tbody>/)[1].matchAll(/<tr data-example="([a-z0-9]+)">([^]*?)<\/tr>/g)];
 assert.deepEqual(rows.map(r=>r[1]),E.TABLE_EXAMPLES.map(x=>x.id));
 for(const [,id,body] of rows){
  const ex=E.TABLE_EXAMPLES.find(x=>x.id===id),o=oracle(ex.set,pairsOf(ex.set,ex.pred));
  const marks=[...body.matchAll(/<td class="(yes|no)">(✓|✗)<\/td>/g)].map(m=>{assert.equal(m[1]==='yes',m[2]==='✓');return m[2]==='✓';});
  assert.deepEqual(marks,[o.reflexive,o.symmetric,o.transitive],id);
 }
 assert.match(text,/Counterexample/);assert.match(main,/S: 1 divides 2, but 2 does not divide 1/);assert.match(main,/T: R\(1, 2\) and R\(2, 3\), but ¬R\(1, 3\)/);
});

test('page: the worked answers and practice answers match independent computations',()=>{
 // mod 3 on {0, …, 8}: three classes.
 assert.match(text,/\[0\] = \{0, 3, 6\}, \[1\] = \{1, 4, 7\} and \[2\] = \{2, 5, 8\}\. There are 3 classes/);
 // Practice 1: an equivalence relation with 2 classes.
 const p1=parse('aa bb cc dd ac ca cd dc ad da'),o1=oracle(L,p1);
 assert.ok(o1.reflexive&&o1.symmetric&&o1.transitive);
 const cls=[];for(const a of L)if(!cls.some(c=>c.includes(a)))cls.push(L.filter(b=>p1.some(([x,y])=>x===a&&y===b)));
 assert.deepEqual(cls,[['a','c','d'],['b']]);
 assert.match(main,/id="practice-1"><p>On A = \{a, b, c, d\}, let R = \{\(a, a\), \(b, b\), \(c, c\), \(d, d\), \(a, c\), \(c, a\), \(c, d\), \(d, c\), \(a, d\), \(d, a\)\}/);
 assert.match(main,/<strong>2 classes<\/strong>: \{a, c, d\} and \{b\}/);
 // Practice 2: only antisymmetric and transitive.
 const o2=oracle(L,parse('ab bc ac dd'));assert.deepEqual(o2,{reflexive:false,symmetric:false,antisymmetric:true,transitive:true});
 assert.match(main,/let R = \{\(a, b\), \(b, c\), \(a, c\), \(d, d\)\}/);
 // Practice 3: remainders mod 4 on {1, …, 10}.
 const by=new Map();for(const x of range(1,10))by.set(x%4,[...(by.get(x%4)??[]),x]);
 const sizes=[...by.values()].sort((a,b)=>a[0]-b[0]);assert.equal(sizes.length,4);
 const and=xs=>xs.slice(0,-1).join(', ')+' and '+xs.at(-1);
 assert.ok(text.includes(`4 classes : ${and(sizes.map(c=>`{${c.join(', ')}}`))}, of sizes ${and(sizes.map(c=>c.length))}`),'practice 3');
 // Practice 4: 3x mod 7 is a bijection.
 const v=range(0,6).map(x=>(3*x)%7);assert.equal(new Set(v).size,7);assert.match(text,new RegExp(`values for x = 0, …, 6 are ${v.join(', ')}`));
 // The function examples.
 assert.match(text,/takes the values 0, 2, 4, 1, 3, so it is a bijection/);
});

test('page: sections, labelled controls, figure title, explorer defaults and neutral wording',()=>{
 assert.match(html,/<main id="main" class="lab" data-basis="syllabus-open-sources">/);
 for(const id of ['conventions','sets','relations','properties','property-table','equivalence','explorer','partial-orders','functions','misconceptions','practice','sources'])assert.equal(html.split(`id="${id}"`).length,2,id);
 const order=['id="sets"','id="relations"','id="properties"','id="equivalence"','id="explorer"','id="partial-orders"','id="functions"','id="practice"'].map(x=>html.indexOf(x));
 assert.deepEqual([...order].sort((a,b)=>a-b),order,'sections in teaching order');
 // Reflexive, symmetric, transitive are introduced in that order.
 const sec=main.slice(main.indexOf('id="properties"'));
 assert.ok(sec.indexOf('<strong>Reflexive:')<sec.indexOf('<strong>Symmetric:')&&sec.indexOf('<strong>Symmetric:')<sec.indexOf('<strong>Transitive:'));
 for(const m of main.matchAll(/<(input|select)\b[^>]*\bid="([^"]+)"/g))assert.match(main,new RegExp(`<label for="${m[2]}"`),m[2]+' has a label');
 assert.match(main,/<svg id="rx-graph" role="img" aria-labelledby="rx-graph-title"[^>]*><title id="rx-graph-title">/);
 assert.match(main,/<p class="result formula" id="rx-pairs" role="status">/);
 const opts=[...main.match(/<select id="rx-preset">([^]*?)<\/select>/)[1].matchAll(/<option value="([^"]+)"( selected)?>([^<]*)</g)];
 assert.deepEqual(opts.map(o=>[o[1],o[3]]),E.GRID_PRESETS.map(p=>[p.id,p.label]));assert.equal(opts.find(o=>o[2])[1],E.DEFAULT_GRID.id);
 assert.match(main,/<div class="actions"><button type="button" id="rx-reset">Reset<\/button><\/div>/);
 assert.match(text,/Original illustration/);assert.match(text,/Independent practice/);
 assert.doesNotMatch(text,/\b(lectures?|homework|HW|exams?|recitation|slides?|transcripts?|instructor|professor|syllabus)\b|in class|the course/i);
});

test('page: links to neighbouring lessons, the textbook appendix and the registered open sources',()=>{
 for(const [href,file,id] of [['./logic.html#predicates','logic','predicates'],['./graph-traversal.html#representations','graph-traversal','representations'],['./graph-traversal.html#topological','graph-traversal','topological']]){
  assert.ok(main.includes(`href="${href}"`),href);
  assert.ok(readFileSync(new URL(`../site/visualizations/${file}.html`,import.meta.url),'utf8').includes(`id="${id}"`),href);
 }
 const sources=JSON.parse(readFileSync(new URL('../content/open-sources.json',import.meta.url),'utf8')).sources;
 for(const url of ['https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/','https://discrete.openmathbooks.org/dmoi4.html','https://rhhanson-umd.github.io/math/set-theory/','https://rhhanson-umd.github.io/math/relations-equivalence-orders/','https://rhhanson-umd.github.io/math/functions-injective-surjective/']){
  assert.ok(main.includes(`href="${url}"`),url);assert.ok(sources.some(s=>s.url===url),url+' is registered');
 }
 assert.match(text,/Appendix B\.1–B\.3/);assert.match(text,/CC BY-SA 4\.0/);assert.match(text,/CC BY-NC-SA 4\.0/);
});
