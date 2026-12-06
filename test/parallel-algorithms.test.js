import test from 'node:test';import assert from 'node:assert/strict';
import {reductionTrace,prefixTrace,compactByFlag,workDepthBound,summationForms,scheduleRounds} from '../site/visualizations/parallel-algorithms-engine.js';
test('lecture eight-element summation model: two n operations, log n plus two rounds',()=>{
 const a=[3,-1,4,1,5,9,-2,6],r=reductionTrace(a);
 assert.equal(r.sum,25);assert.equal(r.work,2*a.length);assert.equal(r.additionWork,a.length-1);
 assert.equal(r.depth,Math.log2(a.length)+2);
 assert.deepEqual(r.rounds.map(x=>x.operations),[8,4,2,1,1]);
 assert.deepEqual(r.wdProcessorTime(2).perRound,[4,2,1,1,1]);
});
test('prefix scan independently verified with a serial oracle for signed arrays',()=>{
 let state=11;const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return (state%21)-10;};
 for(const n of [1,2,4,8,16,32,64]){
  for(let trial=0;trial<7;trial++){
   const a=Array.from({length:n},rnd),r=prefixTrace(a);let sum=0;
   const expected=a.map(x=>(sum+=x));
   assert.deepEqual(r.inclusive,expected);assert.equal(r.total,expected.at(-1));
   assert.deepEqual(r.exclusive,expected.map((x,i)=>x-a[i]));
   assert.ok(r.additionWork<=3*n);assert.equal(r.depth,2*Math.log2(n)+1);
  }
 }
});
test('compaction remains stable; all flags zero or one and invalid flags',()=>{
 for(const [a,flags,expected] of [
  [[8,7,6,5],[0,1,1,0],[7,6]],
  [[1,2,3,4],[0,0,0,0],[]],
  [[1,2,3,4],[1,1,1,1],[1,2,3,4]]]){
  let r=compactByFlag(a,flags);assert.deepEqual(r.output,expected);
 }
 assert.throws(()=>compactByFlag([1,2],[1,2]),RangeError);
});
test('work-depth bounded processor tradeoff and invalid models',()=>{
 const b=workDepthBound(16,5,2);
 assert.equal(b.lowerBound,8);assert.equal(b.upperBoundIllustration,13);
 assert.throws(()=>reductionTrace([1,2,3]));assert.throws(()=>prefixTrace([]));
 assert.throws(()=>workDepthBound(2,0,1));assert.throws(()=>reductionTrace([NaN]));
});
test('summation in two forms: work-depth totals 2n; PRAM holds n processors, n log n for the addition rounds',()=>{
 const f=summationForms([3,1,4,1,5,9,2,6]);
 assert.deepEqual(f.rounds.map(r=>r.active),[8,4,2,1,1]);assert.deepEqual(f.rounds.map(r=>r.idle),[0,4,6,7,7]);
 assert.equal(f.workDepthWork,16);assert.equal(f.pramWork,40);assert.equal(f.pramAdditionWork,24);assert.equal(f.idleSlots,24);assert.equal(f.sum,31);
 for(let k=0;k<=7;k++){
  const n=2**k,g=summationForms(Array.from({length:n},(_,i)=>i-3));
  assert.equal(g.workDepthWork,2*n);assert.equal(g.additionRounds,k);
  assert.equal(g.pramAdditionWork,n*k);assert.equal(g.pramWork,n*(k+2));
  assert.equal(g.pramWork-g.idleSlots,g.workDepthWork);
  assert.ok(g.rounds.every(r=>r.active+r.idle===n&&r.active>=1));
 }
});
test('scheduling theorem: ceil(x_i/p) per round matches brute-force simulation and stays within x/p + t',()=>{
 const brute=(x,p)=>{let left=x,steps=0;while(left>0){left-=Math.min(p,left);steps++;}return steps;};
 let state=7;const rnd=m=>{state=(Math.imul(state,1103515245)+12345)>>>0;return state%m;};
 for(let trial=0;trial<300;trial++){
  const t=1+rnd(12),xs=Array.from({length:t},()=>rnd(50)),p=1+rnd(9),r=scheduleRounds(xs,p);
  r.perRound.forEach((q,i)=>{assert.equal(q.steps,brute(xs[i],p));assert.ok(q.steps<=q.bound);});
  assert.equal(r.steps,xs.reduce((a,x)=>a+brute(x,p),0));assert.ok(r.steps<=r.bound);
  assert.ok(r.steps>=Math.max(r.work/p,xs.filter(x=>x>0).length));
 }
 const exact=scheduleRounds([8,4,2,1,1],2);assert.deepEqual(exact.perRound.map(q=>q.steps),[4,2,1,1,1]);
 assert.equal(exact.steps,9);assert.equal(exact.bound,13);
 assert.equal(scheduleRounds([12,6],3).steps,6);assert.equal(scheduleRounds([12,6],3).bound,8);
 for(const [xs,p] of [[[],2],[[1.5],2],[[-1],2],[[3],0],[[3],5000]])assert.throws(()=>scheduleRounds(xs,p),RangeError);
});
