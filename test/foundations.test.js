import test from 'node:test';import assert from 'node:assert/strict';
import{mergeSortTrace,lomutoPartitionTrace,deterministicSelect,formatSelectStep,recurrenceLevels}from '../site/visualizations/foundations-engine.js';
test('merge sort matches independent numeric sort, empty and duplicates',()=>{
 for(const a of [[],[2],[3,2,1,3],[8,5,-1,0,12,12,6]])assert.deepEqual(mergeSortTrace(a).sorted,a.slice().sort((x,y)=>x-y));});
test('partition is a correct permutation and bounds both sides',()=>{
 for(const a of [[7,2,5,1,6],[3,3,3],[1],[-2,5,-1,0]]){let r=lomutoPartitionTrace(a);assert.deepEqual(r.values.slice().sort((x,y)=>x-y),a.slice().sort((x,y)=>x-y));assert.ok(r.values.slice(0,r.pivotIndex).every(x=>x<=r.pivot));assert.ok(r.values.slice(r.pivotIndex+1).every(x=>x>r.pivot));}});
test('deterministic selection matches independent sorted oracle for all ranks',()=>{
 const a=[11,-1,3,9,7,7,15,0,2,6,19,4,8,10,1,2,5];for(let k=1;k<=a.length;k++)assert.equal(deterministicSelect(a,k).value,a.slice().sort((x,y)=>x-y)[k-1]);assert.throws(()=>deterministicSelect(a,0));});
test('recursion tree work at a=b=2 p=1 is n per full level',()=>{
 const r=recurrenceLevels(16,2,2,1);assert.deepEqual(r.slice(0,5).map(x=>x.work),[16,16,16,16,16]);assert.equal(r.at(-1).size,1);assert.throws(()=>recurrenceLevels(0));});

import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../site/visualizations/foundations.html',import.meta.url),'utf8');
const text=page.replace(/<script[\s\S]*?<\/script>/g,'').replace(/<[^>]+>/g,' ');
test('merge sort splits at q = floor((p+r)/2), so the left half holds ceil(n/2) elements',()=>{
 for(const n of [2,3,5,6,7,9]){const a=Array.from({length:n},(_,i)=>(7*i+3)%n);const top=mergeSortTrace(a).trace.at(-1);assert.equal(top.left.length,Math.ceil(n/2));assert.equal(top.right.length,Math.floor(n/2));}});
test('partition trace reports 1-based positions and the pivot position q',()=>{
 const r=lomutoPartitionTrace([5,9,2,7,4]);assert.equal(r.pivot,4);assert.equal(r.pivotIndex+1,2);
 assert.match(r.steps[1].rule,/A\[1\]/);assert.match(r.steps.at(-1).rule,/A\[i \+ 1\]/);});
test('page sections follow the development order and keep the linked anchors',()=>{
 const ids=[...page.matchAll(/<section class="panel" id="([\w-]+)"/g)].map(m=>m[1]);
 assert.deepEqual(ids,['ram','asymptotics','quick','growth','randomized-quick','minmax','merge','select']);});
test('every control the page script uses exists in the page',()=>{
 const script=page.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
 const used=new Set([...script.matchAll(/\$\('([\w-]+)'\)/g)].map(m=>m[1]));
 for(const x of ['n','a','b','pow'])used.add(x);
 for(const id of used)assert.ok(page.includes(`id="${id}"`),id);});
test('page states the notation line and the key results in text',()=>{
 for(const s of ['1-based arrays','A[p..r]','base 2','α always denotes a positive constant',
  'random-access machine','tight order','Symmetry holds only for Θ','Transpose symmetry for O and Ω',
  'induction on j','c(r − p + 1)','charging scheme','Lemma 7.1','2/(j − i + 1)','k = j − i','Harmonic bound',
  'Theorem 4.1','regularity condition','leaves against the root','c ≥ 4α',
  'sentinel ∞','q = ⌊(p + r)/2⌋','i = ⌊(n + 1)/2⌋','Direct probability','Indicators',
  '(2/n) Σ_{k=⌊n/2⌋}^{n−1} E[T(k)] + αn','groups of 5','3n/10 − 6','7n/10 + 6','n ≥ 140','c ≥ 20α',
  'about 3n/2','n − 1 comparisons'])assert.ok(text.includes(s),s);
 assert.ok(text.indexOf('Hint')<text.indexOf('Answer sketch'));});

test('selection readout describes every step, including directly sorted subarrays',()=>{
 const a=[11,-1,3,9,7,7,15,0,2,6,19,4,8,10,1,2,5];
 for(let k=1;k<=a.length;k++){const steps=deterministicSelect(a,k).history.map(formatSelectStep);
  for(const s of steps)assert.match(s,/^size \d+, (sorted directly|pivot -?\d+, below\/equal\/above \d+\/\d+\/\d+)$/);}
 assert.equal(formatSelectStep({size:3,pivot:2,note:'Base case'}),'size 3, sorted directly');
});
