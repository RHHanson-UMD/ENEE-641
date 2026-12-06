/**
 * Independent demonstrations for the ENEE 641 parallel-algorithms lesson.
 * Source: ENEE 641 instructor slides, parallel algorithms, introductory classes,
 * slides 19–20, 28–36 and 42–45. Lecture 23 (December 3, 2026) taught the PRAM
 * model, summation in PRAM and work–depth form, the work–depth-to-PRAM scheduling
 * theorem and the work and depth of BFS; prefix sums and compaction come later in
 * the deck. All examples here are original. Arrays use JS 0-based positions while
 * the instructor's pseudocode uses 1-based PRAM indexing.
 */
function check(values) {
  if (!Array.isArray(values) || !values.length || values.length>128 ||
      values.some(x=>!Number.isSafeInteger(x))) throw new RangeError('Provide 1–128 safe integers');
  if ((values.length&(values.length-1))!==0) throw new RangeError('Use a power-of-two count for the balanced-tree model');
}
export function reductionTrace(values) {
  check(values);
  const rounds=[{stage:'Input / parallel copy',values:values.slice(),active:values.length,operations:values.length}];
  let cur=values.slice(),adds=0;
  while(cur.length>1){
    const next=[];
    for(let i=0;i<cur.length;i+=2)next.push(cur[i]+cur[i+1]);
    adds+=next.length;
    rounds.push({stage:'Pairwise addition',values:next,active:next.length,operations:next.length});
    cur=next;
  }
  rounds.push({stage:'Output',values:cur.slice(),active:1,operations:1});
  const work=rounds.reduce((s,r)=>s+r.operations,0);
  return {sum:cur[0],rounds,work,additionWork:adds,depth:rounds.length,
    wdProcessorTime:(p)=>processorTime(rounds.map(x=>x.operations),p)};
}
function processorTime(ops,p) {
  if(!Number.isInteger(p)||p<1||p>4096)throw new RangeError('Processors must be 1..4096');
  return {processors:p,perRound:ops.map(n=>Math.ceil(n/p)),rounds:ops.reduce((t,n)=>t+Math.ceil(n/p),0)};
}
/**
 * Work-efficient inclusive scan via Blelloch upsweep and downsweep.
 * The slide's prefix routine has equivalent O(n) work/O(log n) depth,
 * but uses a different tree-based pseudocode. Do not label as a literal trace.
 */
export function prefixTrace(values) {
  check(values);
  const n=values.length,a=values.slice(),rounds=[];
  for(let span=2;span<=n;span*=2) {
    const changed=[];
    for(let end=span-1;end<n;end+=span){a[end]+=a[end-span/2];changed.push(end);}
    rounds.push({phase:'Upsweep',span,values:a.slice(),updated:changed,operations:changed.length});
  }
  const total=a[n-1];a[n-1]=0;
  rounds.push({phase:'Root identity',span:n,values:a.slice(),updated:[n-1],operations:0});
  for(let span=n;span>=2;span/=2){
    const changed=[];
    for(let end=span-1;end<n;end+=span){
      const left=end-span/2,t=a[left];a[left]=a[end];a[end]=t+a[end];changed.push(left,end);
    }
    rounds.push({phase:'Downsweep',span,values:a.slice(),updated:changed,operations:span? n/span:0});
  }
  const exclusive=a.slice(),inclusive=exclusive.map((v,i)=>v+values[i]);
  rounds.push({phase:'Inclusive output',span:1,values:inclusive.slice(),updated:values.map((_,i)=>i),operations:n});
  return {inclusive,exclusive,total,rounds,additionWork:rounds.reduce((x,r)=>x+r.operations,0),depth:2*Math.log2(n)+1};
}
export function compactByFlag(values,flags){
  check(values);
  if(!Array.isArray(flags)||flags.length!==values.length||flags.some(x=>x!==0&&x!==1))
    throw new RangeError('Flags must be binary and match input length');
  const r=prefixTrace(flags),output=Array(r.total);
  for(let i=0;i<values.length;i++)if(flags[i])output[r.inclusive[i]-1]=values[i];
  return {prefix:r.inclusive,output,mapping:values.map((v,i)=>flags[i]?r.inclusive[i]-1:null),scan:r};
}
export function workDepthBound(work,depth,processors){
  if(![work,depth,processors].every(Number.isFinite)||!Number.isInteger(work)||!Number.isInteger(depth)||!Number.isInteger(processors)||work<0||depth<1||processors<1)throw new RangeError('Nonnegative integer work and positive integer depth, processors required');
  return {work,depth,processors,lowerBound:Math.max(work/processors,depth),upperBoundIllustration:work/processors+depth};
}

/**
 * The balanced-tree summation of reductionTrace in its two forms (Lecture 23, slides 30–36).
 * Work–depth form: only the operations a round performs are counted, n + n/2 + … + 1 (+1 output) = 2n.
 * PRAM form: n processors are held for every round, so idle processors count too: n·T processor-steps for
 * T = log2(n) + 2 rounds, of which the log2(n) addition rounds alone take n·log2(n). Both are exact for n = 2^k.
 */
export function summationForms(values) {
  const r=reductionTrace(values),n=values.length;
  const rounds=r.rounds.map(x=>({stage:x.stage,active:x.operations,idle:n-x.operations}));
  const additionRounds=rounds.filter(x=>x.stage==='Pairwise addition').length;
  return {n,depth:r.depth,rounds,additionRounds,sum:r.sum,
    workDepthWork:r.work,pramProcessors:n,pramWork:n*r.depth,pramAdditionWork:n*additionRounds,idleSlots:n*r.depth-r.work};
}
/**
 * Scheduling theorem (Lecture 23, slide 34): a work–depth algorithm whose round i performs x_i operations runs
 * on p PRAM processors with round i taking ceil(x_i/p) steps, and ceil(x_i/p) <= x_i/p + 1. Summing over the
 * t rounds gives at most x/p + t steps for total work x, i.e. O(W/p + T).
 */
export function scheduleRounds(xs,p) {
  if(!Array.isArray(xs)||!xs.length||xs.length>64||xs.some(x=>!Number.isInteger(x)||x<0||x>1e6))
    throw new RangeError('Provide 1–64 round sizes, each an integer from 0 to 1000000');
  if(!Number.isInteger(p)||p<1||p>4096)throw new RangeError('Processors must be 1..4096');
  const perRound=xs.map(x=>({ops:x,steps:Math.ceil(x/p),bound:x/p+1}));
  const work=xs.reduce((a,b)=>a+b,0),steps=perRound.reduce((a,r)=>a+r.steps,0);
  return {processors:p,rounds:xs.length,work,perRound,steps,bound:work/p+xs.length};
}
