import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LITERALS,DEFAULT_ASSIGNMENT,PROVENANCE,TARGET,NUMBERS,CLAUSES,evaluateSubsetSum} from '../site/visualizations/subset-sum-engine.js';

const holds=(c,a)=>c.some(l=>(a[Math.abs(l)-1]===1)===(l>0));
const assignments=Array.from({length:8},(_,n)=>[n&1,(n>>1)&1,(n>>2)&1]);

test('default formula: an original 3-variable, 4-clause example in the style of CLRS 3e §34.5.5',()=>{
 assert.match(PROVENANCE,/^Original example in the style of CLRS 3e, §34\.5\.5$/);
 assert.equal(LITERALS.length,4);
 assert.ok(LITERALS.every(c=>c.length===3&&new Set(c.map(Math.abs)).size===3));
 const sat=assignments.filter(a=>LITERALS.every(c=>holds(c,a)));
 assert.ok(sat.length>0&&sat.length<8,'satisfiable, but not by every assignment');
 // The default assignment satisfies every clause and shows all three slack cases (1, 2 and 3 true literals).
 const counts=LITERALS.map(c=>c.filter(l=>(DEFAULT_ASSIGNMENT[Math.abs(l)-1]===1)===(l>0)).length);
 assert.deepEqual([...new Set(counts)].sort(),[1,2,3]);
 assert.equal(TARGET,'1114444');
});

test('digit rows follow the clause literals, checked independently',()=>{
 for(const r of NUMBERS.filter(r=>r.kind==='variable')){
  const lit=r.value?r.variable+1:-(r.variable+1);
  const expected=[0,1,2].map(i=>i===r.variable?1:0).join('')+LITERALS.map(c=>c.includes(lit)?1:0).join('');
  assert.equal(r.digits,expected,r.label);
 }
 assert.equal(NUMBERS.length,14);
});

test('some subset of the 14 numbers sums to the target exactly when the formula is satisfiable (brute force over 2^14)',()=>{
 const values=NUMBERS.map(r=>Number(r.digits)),target=Number(TARGET);
 let reachable=false;
 for(let m=0;m<1<<values.length&&!reachable;m++){let s=0;for(let i=0;i<values.length;i++)if(m>>i&1)s+=values[i];reachable=s===target;}
 assert.equal(reachable,assignments.some(a=>LITERALS.every(c=>holds(c,a))));
 for(const a of assignments){
  const r=evaluateSubsetSum(a);
  assert.equal(r.formulaSatisfied,LITERALS.every(c=>holds(c,a)));assert.equal(r.matchesTarget,r.formulaSatisfied);
  assert.deepEqual(r.clauses,CLAUSES.map(f=>f(a)));
 }
});

test('the page shows the engine formula and starts on the default assignment',()=>{
 const html=readFileSync(new URL('../site/visualizations/subset-sum.html',import.meta.url),'utf8');
 const shown=[...html.matchAll(/<span class="formula-label">C<sub>\d<\/sub><\/span><span>([\s\S]*?)<\/span><\/div>/g)]
  .map(m=>m[1].replace(/&not;x<sub>(\d)<\/sub>/g,'-$1').replace(/x<sub>(\d)<\/sub>/g,'$1').split(' &or; ').map(Number));
 assert.deepEqual(shown,LITERALS);
 const initial=[0,1,2].map(i=>Number(html.match(new RegExp(`<select id="input-${i}">[\\s\\S]*?<option value="(\\d)" selected>`))[1]));
 assert.deepEqual(initial,DEFAULT_ASSIGNMENT);
});
