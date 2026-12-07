/**
 * Pure engine for the ENEE 641 lesson on parallel prefix sums, pointer jumping and list ranking (no DOM).
 * Notation follows the parallel-algorithms page: arrays are 1-indexed and written A(i); log means log₂; n = 2ᵏ for the
 * tree algorithms; W counts operations (work) and T counts rounds (time). One assignment or one application of the
 * operator to produce a new cell value is one operation. Arrays returned here are 0-based JavaScript arrays whose
 * entry j holds the 1-indexed cell j + 1.
 */

/** Associative operators. Segmented sum works on pairs (f, x): f = 1 marks the first element of a segment. */
export const OPERATORS={
 sum:{label:'sum (+)',symbol:'+',combine:(a,b)=>a+b,show:a=>String(a)},
 max:{label:'maximum',symbol:'max',combine:(a,b)=>Math.max(a,b),show:a=>String(a)},
 segsum:{label:'segmented sum',symbol:'⊕',combine:(a,b)=>({f:a.f||b.f?1:0,x:b.f?b.x:a.x+b.x}),show:a=>(a.f?'|':'')+a.x},
};

const isInt=x=>Number.isInteger(x)&&Math.abs(x)<=1e6;
function checkValues(values,{power2=true,max=64}={}){
 if(!Array.isArray(values)||values.length<1)throw new RangeError('Enter at least one value.');
 if(values.length>max)throw new RangeError('Use at most '+max+' values.');
 if(!values.every(isInt))throw new RangeError('Values must be integers between −1000000 and 1000000.');
 const k=Math.log2(values.length);
 if(power2&&!Number.isInteger(k))throw new RangeError('The number of values must be a power of two (1, 2, 4, 8, 16, …).');
 return k;
}
function checkFlags(flags,n){
 if(!Array.isArray(flags)||flags.length!==n)throw new RangeError('Give one flag (0 or 1) per value: '+n+' flags.');
 if(!flags.every(f=>f===0||f===1))throw new RangeError('Flags must be 0 or 1.');
}

/** Parses "3, -1, 4" into numbers; throws on an empty or non-numeric entry. */
export function parseList(text){
 const parts=String(text).split(',').map(s=>s.trim());
 if(parts.length===1&&parts[0]==='')return [];
 const out=parts.map(s=>s===''?NaN:Number(s.replaceAll('−','-')));
 if(out.some(x=>!Number.isFinite(x)))throw new RangeError('Use comma-separated numbers.');
 return out;
}

/**
 * Balanced-tree prefix computation.
 * Copy:     B(0,i) := A(i)                                    1 round, n operations
 * Upsweep:  B(h,i) := B(h−1,2i−1) ∗ B(h−1,2i), h = 1..k        k rounds, n/2ʰ operations each
 * Downsweep, h = k down to 0, 1 ≤ i ≤ n/2ʰ:
 *   i = 1:    C(h,1) := B(h,1)
 *   i even:   C(h,i) := C(h+1,i/2)
 *   i odd>1:  C(h,i) := C(h+1,(i−1)/2) ∗ B(h,i)              k + 1 rounds, n/2ʰ operations each
 * Output C(0,i) = A(1) ∗ … ∗ A(i). With erew, each downsweep level h < k is split into a sub-round for even i and one
 * for odd i, so that no cell is read twice in one round.
 * Returns the levels B[h][i−1], C[h][i−1] (null until written in the returned per-round snapshots), the rounds and
 * W = 4n − 2, T = 2k + 2 (or 3k + 2 with erew).
 */
export function treeScan(values,{op='sum',flags=null,erew=false}={}){
 const k=checkValues(values),n=values.length,O=OPERATORS[op];
 if(!O)throw new RangeError('Unknown operator.');
 if(op==='segsum')checkFlags(flags,n);
 const A=op==='segsum'?values.map((x,j)=>({f:flags[j],x})):[...values];
 const B=Array.from({length:k+1},(_,h)=>Array(n>>h).fill(null)),C=Array.from({length:k+1},(_,h)=>Array(n>>h).fill(null));
 const rounds=[];let work=0;
 const snap=(phase,level,label,nodes,reads)=>{work+=nodes.length;rounds.push({phase,level,label,nodes,reads,ops:nodes.length,work,time:rounds.length+1,
  B:B.map(r=>[...r]),C:C.map(r=>[...r])});};
 // copy
 const copyNodes=[];for(let i=1;i<=n;i++){B[0][i-1]=A[i-1];copyNodes.push([0,i]);}
 snap('copy',0,'Copy: B(0,i) := A(i)',copyNodes,copyNodes.map(([,i])=>'A'+i));
 for(let h=1;h<=k;h++){
  const nodes=[],reads=[];
  for(let i=1;i<=n>>h;i++){B[h][i-1]=O.combine(B[h-1][2*i-2],B[h-1][2*i-1]);nodes.push([h,i]);reads.push(`B${h-1},${2*i-1}`,`B${h-1},${2*i}`);}
  snap('up',h,'Upsweep level '+h+': B('+h+',i) := B('+(h-1)+',2i−1) '+O.symbol+' B('+(h-1)+',2i)',nodes,reads);
 }
 const down=(h,which)=>{
  const nodes=[],reads=[],m=n>>h;
  for(let i=1;i<=m;i++){
   const even=i%2===0;
   if(which==='even'&&!even)continue;if(which==='odd'&&even)continue;
   if(i===1){C[h][0]=B[h][0];reads.push(`B${h},1`);}
   else if(even){C[h][i-1]=C[h+1][i/2-1];reads.push(`C${h+1},${i/2}`);}
   else{C[h][i-1]=O.combine(C[h+1][(i-1)/2-1],B[h][i-1]);reads.push(`C${h+1},${(i-1)/2}`,`B${h},${i}`);}
   nodes.push([h,i]);
  }
  const what=which==='even'?' (even i)':which==='odd'?' (odd i)':'';
  snap('down',h,'Downsweep level '+h+what+': C('+h+',i) from C('+(h+1)+',·) and B('+h+',i)',nodes,reads);
 };
 for(let h=k;h>=0;h--){
  if(h===k){const nodes=[[k,1]];C[k][0]=B[k][0];snap('down',k,'Downsweep level '+k+': C('+k+',1) := B('+k+',1)',nodes,[`B${k},1`]);}
  else if(erew){down(h,'even');down(h,'odd');}
  else down(h,null);
 }
 const prefix=C[0].slice();
 return {n,k,op,erew,A,B,C,rounds,work,time:rounds.length,prefix,show:O.show};
}

/** Cells read more than once in one round (concurrent reads). */
export const concurrentReads=round=>{const seen=new Set(),dup=new Set();for(const r of round.reads){if(seen.has(r))dup.add(r);seen.add(r);}return [...dup];};

/**
 * The doubling scan: S(i) := A(i); then for d = 1, 2, 4, …, n/2, for d < i ≤ n pardo S(i) := S(i−d) ∗ S(i).
 * W = n + Σ (n − d) = n log n + 1 operations, T = log n + 1 rounds (n = 2ᵏ).
 */
export function doublingScan(values,{op='sum'}={}){
 const k=checkValues(values),n=values.length,O=OPERATORS[op];
 if(!O||op==='segsum')throw new RangeError('Use sum or maximum here.');
 let S=[...values],work=n;const rounds=[{d:0,ops:n,values:[...S]}];
 for(let d=1;d<n;d*=2){const next=S.map((x,j)=>j>=d?O.combine(S[j-d],x):x);S=next;work+=n-d;rounds.push({d,ops:n-d,values:[...S]});}
 return {n,k,rounds,work,time:rounds.length,prefix:S};
}

/** Closed forms for n = 2ᵏ: tree W = 4n − 2, T = 2k + 2 (EREW split 3k + 2); doubling W = kn + 1, T = k + 1; serial n − 1. */
export function costs(k){
 if(!Number.isInteger(k)||k<0||k>30)throw new RangeError('k must be an integer from 0 to 30.');
 const n=2**k;
 return {n,k,tree:{work:4*n-2,time:2*k+2},treeErew:{work:4*n-2,time:3*k+2},doubling:{work:k*n+1,time:k+1},serial:Math.max(n-1,0)};
}

/** Operations per round for each algorithm, for the scheduling readout. */
export function roundProfile(algorithm,k){
 if(!Number.isInteger(k)||k<0||k>20)throw new RangeError('k must be an integer from 0 to 20.');
 const n=2**k,xs=[];
 if(algorithm==='tree'||algorithm==='treeErew'){
  xs.push(n);for(let h=1;h<=k;h++)xs.push(n>>h);xs.push(1);
  for(let h=k-1;h>=0;h--){const m=n>>h;if(algorithm==='treeErew')xs.push(m/2,m/2);else xs.push(m);}
 }else if(algorithm==='doubling'){xs.push(n);for(let d=1;d<n;d*=2)xs.push(n-d);}
 else if(algorithm==='listRank'){xs.push(n);for(let j=0;j<k;j++)xs.push(n);}
 else throw new RangeError('Unknown algorithm.');
 return xs;
}

/** Sufficiency-theorem schedule: round i takes ⌈xᵢ/p⌉ steps; total ≤ W/p + T. */
export function schedule(xs,p){
 if(!Number.isInteger(p)||p<1||p>1e6)throw new RangeError('p must be an integer from 1 to 1000000.');
 if(!xs.length||!xs.every(x=>Number.isInteger(x)&&x>=0))throw new RangeError('Each round needs a whole number of operations.');
 const perRound=xs.map(x=>({ops:x,steps:Math.ceil(x/p)}));
 const work=xs.reduce((a,b)=>a+b,0),rounds=xs.length,steps=perRound.reduce((a,r)=>a+r.steps,0);
 return {perRound,work,rounds,p,steps,bound:work/p+rounds,lower:Math.max(work/p,xs.filter(x=>x>0).length)};
}

/** Serial operation count used for speed-up: n − 1 combinations for prefix sums, n − 1 pointer steps for ranking. */
export const serialWork=k=>Math.max(2**k-1,1);

/**
 * List ranking by pointer jumping. order = the positions 1..n in list order, head first. S(i) is the successor of
 * position i, and the tail points to itself. Initially R(i) = 1, and R(tail) = 0. Each of the ⌈log n⌉ rounds does, for
 * every i in parallel: R(i) := R(i) + R(S(i)); S(i) := S(S(i)). After round j, R(i) = min(2ʲ, d(i)), where d(i) is the
 * number of nodes after i. One jump (the pair of updates to R(i) and S(i)) counts as one operation, as does one
 * initialisation. W = n(⌈log n⌉ + 1) operations, T = ⌈log n⌉ + 1 rounds (counting initialisation).
 */
export function listRank(order){
 const n=order.length;
 if(n<1||n>32)throw new RangeError('Use a list of 1 to 32 nodes.');
 if(!order.every(x=>Number.isInteger(x)&&x>=1&&x<=n)||new Set(order).size!==n)throw new RangeError('List the positions 1 to '+n+', each once, head first.');
 let S=Array(n),R=Array(n);
 for(let j=0;j<n;j++){const i=order[j];S[i-1]=j<n-1?order[j+1]:i;R[i-1]=j<n-1?1:0;}
 const tail=order[n-1],head=order[0],jumps=Math.ceil(Math.log2(n));
 const rounds=[{round:0,S:[...S],R:[...R],moved:n,work:n,time:1}];
 for(let r=1;r<=jumps;r++){
  const nR=R.map((x,j)=>x+R[S[j]-1]),nS=S.map(s=>S[s-1]);
  const moved=nS.filter((s,j)=>s!==S[j]).length;
  S=nS;R=nR;rounds.push({round:r,S:[...S],R:[...R],moved,work:n*(r+1),time:r+1});
 }
 return {n,head,tail,order:[...order],rounds,jumps,ranks:R,work:n*(jumps+1),time:jumps+1};
}

/** Packing (compaction): flags F(i) ∈ {0,1}; P = inclusive prefix sums of F by the tree; out(P(i)) := A(i) when F(i)=1. */
export function pack(values,flags){
 checkValues(values);checkFlags(flags,values.length);
 const t=treeScan(flags),out=[];
 values.forEach((x,j)=>{if(flags[j])out[t.prefix[j]-1]=x;});
 return {prefix:t.prefix,positions:flags.map((f,j)=>f?t.prefix[j]:null),output:out,work:t.work+values.length,time:t.time+1};
}

// ---------- practice ----------
/** Deterministic generator (mulberry32). */
export function rng(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const pick=(r,lo,hi)=>lo+Math.floor(r()*(hi-lo+1));
const cells=(X,h,m)=>m===2?`${X}(${h},1) and ${X}(${h},2)`:`${X}(${h},1), …, ${X}(${h},${m})`;
function shuffle(r,a){const x=[...a];for(let i=x.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;}

export const PRACTICE_KINDS=['tree','rank','schedule'];
/** Builds one practice problem of the given kind from a seed; the answer is an array of integers. */
export function makeProblem(kind,seed){
 const r=rng(seed);
 if(kind==='tree'){
  const values=Array.from({length:8},()=>pick(r,-4,9)),t=treeScan(values),phase=r()<0.5?'up':'down';
  if(phase==='up'){const h=pick(r,1,2);return {kind,values,prompt:`Tree prefix sums on A = ${values.join(', ')}. Give ${cells('B',h,8>>h)} after upsweep level ${h}.`,answer:t.B[h].slice(),format:(8>>h)+' integers, comma-separated'};}
  const h=pick(r,0,1);return {kind,values,prompt:`Tree prefix sums on A = ${values.join(', ')}. Give ${cells('C',h,8>>h)} after downsweep level ${h}.`,answer:t.C[h].slice(),format:(8>>h)+' integers, comma-separated'};
 }
 if(kind==='rank'){
  const n=pick(r,6,8),order=shuffle(r,Array.from({length:n},(_,i)=>i+1)),j=pick(r,1,2),L=listRank(order);
  return {kind,order,prompt:`A list on positions 1–${n} runs ${order.join(' → ')} (head first; the tail points to itself, R(tail) = 0, all other R(i) = 1). Give R(1), …, R(${n}) after ${j} pointer-jumping round${j>1?'s':''}.`,answer:L.rounds[j].R.slice(),format:n+' integers, comma-separated'};
 }
 if(kind==='schedule'){
  const k=pick(r,3,8),p=[2,3,4,5,8,16][pick(r,0,5)],c=costs(k),s=schedule(roundProfile('tree',k),p);
  return {kind,k,p,prompt:`The balanced-tree prefix sum on n = ${c.n} values (copy, upsweep, downsweep as on this page). Give W, T and the exact number of steps Σ⌈xᵢ/p⌉ with p = ${p} processors.`,answer:[c.tree.work,c.tree.time,s.steps],format:'three integers: W, T, steps'};
 }
 throw new RangeError('Unknown practice kind.');
}
/** Grades a typed answer: same length and every entry equal. */
export function grade(problem,text){
 let got;try{got=parseList(text);}catch{return {ok:false,message:'Use comma-separated integers ('+problem.format+').'};}
 if(got.length!==problem.answer.length)return {ok:false,message:'Expected '+problem.format+'; you gave '+got.length+'.'};
 const wrong=got.map((x,j)=>x===problem.answer[j]?null:j+1).filter(x=>x!==null);
 return wrong.length?{ok:false,message:'Not yet: entr'+(wrong.length>1?'ies ':'y ')+wrong.join(', ')+' differ'+(wrong.length>1?'':'s')+'.'}:{ok:true,message:'Correct.'};
}
