/**
 * Counting, probability and indicator random variables (CLRS 3e App. C.1–C.3 and §5.2): a pure engine, no DOM.
 * Exact arithmetic throughout: counts are BigInt and probabilities are rationals (Q) with BigInt parts. The only
 * floating-point values are the binomial bounds (n/k)^k and (en/k)^k and the simulated frequencies.
 * All examples, presets and practice problems are this site's own.
 */

/** Notation used in generated text. The page's Conventions note states the same symbols; change them here only. */
export const SYMBOLS={Pr:'Pr',E:'E',Var:'Var',I:'I',H:'H',binom:(n,k)=>`C(${n}, ${k})`};

// ---------- exact rationals ----------
const babs=x=>x<0n?-x:x;
const gcd=(a,b)=>{a=babs(a);b=babs(b);while(b){[a,b]=[b,a%b];}return a;};
/** A rational p/q in lowest terms with q > 0. Accepts numbers (integers) or BigInts. */
export function Q(p,q=1n){
 p=BigInt(p);q=BigInt(q);if(q===0n)throw new RangeError('zero denominator');
 if(q<0n){p=-p;q=-q;}const g=gcd(p,q)||1n;return Object.freeze({p:p/g,q:q/g});
}
export const add=(a,b)=>Q(a.p*b.q+b.p*a.q,a.q*b.q);
export const sub=(a,b)=>Q(a.p*b.q-b.p*a.q,a.q*b.q);
export const mul=(a,b)=>Q(a.p*b.p,a.q*b.q);
export const div=(a,b)=>{if(b.p===0n)throw new RangeError('division by zero');return Q(a.p*b.q,a.q*b.p);};
export const eq=(a,b)=>a.p===b.p&&a.q===b.q;
export const toNumber=a=>Number(a.p)/Number(a.q);
export const fmtQ=a=>a.q===1n?String(a.p):`${a.p}/${a.q}`;
/** Parses an exact answer: an integer, a fraction a/b, or a terminating decimal; null if it is none of these. */
export function parseQ(text){
 const s=String(text??'').trim().replace(/−/g,'-').replace(/\s+/g,'');
 let m=s.match(/^(-?\d+)\/(-?\d+)$/);if(m){if(BigInt(m[2])===0n)return null;return Q(BigInt(m[1]),BigInt(m[2]));}
 m=s.match(/^(-?)(\d*)\.(\d+)$/);if(m){const scale=10n**BigInt(m[3].length);const v=BigInt((m[2]||'0'))*scale+BigInt(m[3]);return Q(m[1]?-v:v,scale);}
 m=s.match(/^-?\d+$/);if(m)return Q(BigInt(s));
 return null;
}

// ---------- counting (App. C.1) ----------
export function factorial(n){let f=1n;for(let i=2n;i<=BigInt(n);i++)f*=i;return f;}
/** C(n, k) as a BigInt; 0 outside 0 ≤ k ≤ n. */
export function binom(n,k){if(k<0||k>n)return 0n;k=Math.min(k,n-k);let r=1n;for(let i=1;i<=k;i++)r=r*BigInt(n-k+i)/BigInt(i);return r;}
export const binomRow=n=>Array.from({length:n+1},(_,k)=>binom(n,k));
export const COUNT_LIMITS={nMax:30,kMax:30};
function checkNK(n,k){
 if(!Number.isInteger(n)||n<1||n>COUNT_LIMITS.nMax)throw new RangeError(`n must be an integer from 1 to ${COUNT_LIMITS.nMax}`);
 if(!Number.isInteger(k)||k<0||k>COUNT_LIMITS.kMax)throw new RangeError(`k must be an integer from 0 to ${COUNT_LIMITS.kMax}`);
}
/** The four selection models: [ordered?, repetition?] → name, formula and count. */
export function countSelections(n,k,ordered,repetition){
 checkNK(n,k);
 if(ordered&&repetition)return {name:'k-strings',formula:'n^k',count:BigInt(n)**BigInt(k)};
 if(ordered)return {name:'k-permutations',formula:'n!/(n − k)!',count:k>n?0n:factorial(n)/factorial(n-k)};
 if(repetition)return {name:'k-multisets',formula:'C(n + k − 1, k)',count:binom(n+k-1,k)};
 return {name:'k-combinations',formula:'C(n, k) = n!/(k!(n − k)!)',count:binom(n,k)};
}
const LETTERS='abcdefghijklmnopqrstuvwxyzαβγδ';
/** The first `limit` selections in lexicographic order, each as a string of letters (a, b, c, …). */
export function listSelections(n,k,ordered,repetition,limit=12){
 checkNK(n,k);const out=[],pick=[];
 const go=start=>{
  if(out.length>=limit)return;
  if(pick.length===k){out.push(ordered?(k?pick.map(i=>LETTERS[i]).join(''):'ε'):'{'+pick.map(i=>LETTERS[i]).join(', ')+'}');return;}
  for(let i=ordered?0:start;i<n&&out.length<limit;i++){
   if(!repetition&&pick.includes(i))continue;
   pick.push(i);go(repetition?i:i+1);pick.pop();
  }
 };
 go(0);return out;
}
/** For 1 ≤ k ≤ n: (n/k)^k ≤ C(n,k) ≤ n^k/k! ≤ (en/k)^k (CLRS 3e App. C.1). */
export function binomialBounds(n,k){
 checkNK(n,k);if(k<1||k>n)throw new RangeError('the bounds need 1 ≤ k ≤ n');
 return {value:binom(n,k),lower:(n/k)**k,middle:Number(BigInt(n)**BigInt(k))/Number(factorial(k)),upper:(Math.E*n/k)**k};
}

// ---------- seeded randomness ----------
/** mulberry32: a small 32-bit PRNG; the same seed always gives the same sequence. */
export function rng(seed){let a=(seed>>>0)||1;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
export const randInt=(r,m)=>Math.floor(r()*m);
/** A uniformly random permutation of 1..n (Fisher–Yates, as RANDOMIZE-IN-PLACE in CLRS 3e §5.3). */
export function randomPermutation(n,r){const a=Array.from({length:n},(_,i)=>i+1);for(let i=n-1;i>0;i--){const j=randInt(r,i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}

// ---------- the two linearity examples (§5.2) ----------
/** Indicator vectors, 1-based position i ↦ index i − 1. */
export const STATS={
 fixed:{label:'fixed points',indicator:(p,i)=>p[i]===i+1?1:0,prob:(n,i)=>Q(1,n)},
 records:{label:'new best so far (left-to-right maxima)',indicator:(p,i)=>p.slice(0,i).every(x=>x<p[i])?1:0,prob:(n,i)=>Q(1,i+1)},
};
export const indicators=(stat,p)=>p.map((_,i)=>STATS[stat].indicator(p,i));
export function harmonic(n,power=1){let h=Q(0);for(let i=1;i<=n;i++)h=add(h,Q(1,BigInt(i)**BigInt(power)));return h;}
/** Number of permutations of n items with no fixed point: D(0) = 1, D(1) = 0, D(m) = (m − 1)(D(m − 1) + D(m − 2)). */
export function derangements(n){const d=[1n,0n];for(let m=2;m<=n;m++)d.push(BigInt(m-1)*(d[m-1]+d[m-2]));return d[n];}
/** counts[j] = number of permutations of n items with exactly j fixed points, or with exactly j left-to-right maxima. */
export function exactCounts(stat,n){
 if(stat==='fixed')return Array.from({length:n+1},(_,j)=>binom(n,j)*derangements(n-j));
 let c=[1n];// unsigned Stirling numbers of the first kind: c(m, j) = c(m − 1, j − 1) + (m − 1)c(m − 1, j)
 for(let m=1;m<=n;m++){const next=Array(m+1).fill(0n);for(let j=1;j<=m;j++)next[j]=(c[j-1]??0n)+BigInt(m-1)*(c[j]??0n);c=next;}
 return c;
}
export function exactMoments(stat,n){
 const c=exactCounts(stat,n),total=factorial(n);let m1=Q(0),m2=Q(0);
 c.forEach((x,j)=>{m1=add(m1,Q(x*BigInt(j),total));m2=add(m2,Q(x*BigInt(j*j),total));});
 return {dist:c.map(x=>Q(x,total)),mean:m1,variance:sub(m2,mul(m1,m1))};
}
export const LAB_LIMITS={nMin:2,nMax:12,trialsMin:10,trialsMax:20000};
/** Simulates `trials` uniform permutations of n items from one seed and tallies the count and each indicator. */
export function simulate(stat,n,trials,seed){
 if(!(stat in STATS))throw new RangeError('unknown statistic');
 if(!Number.isInteger(n)||n<LAB_LIMITS.nMin||n>LAB_LIMITS.nMax)throw new RangeError(`n must be an integer from ${LAB_LIMITS.nMin} to ${LAB_LIMITS.nMax}`);
 if(!Number.isInteger(trials)||trials<LAB_LIMITS.trialsMin||trials>LAB_LIMITS.trialsMax)throw new RangeError(`trials must be an integer from ${LAB_LIMITS.trialsMin} to ${LAB_LIMITS.trialsMax}`);
 if(!Number.isInteger(seed)||seed<1||seed>2**31-1)throw new RangeError('seed must be a positive integer');
 const r=rng(seed),hist=Array(n+1).fill(0),hits=Array(n).fill(0);let sum=0,sample=null;
 for(let t=0;t<trials;t++){
  const p=randomPermutation(n,r),ind=indicators(stat,p),x=ind.reduce((a,b)=>a+b,0);
  if(!sample)sample={perm:p,ind};hist[x]++;sum+=x;ind.forEach((v,i)=>{hits[i]+=v;});
 }
 return {stat,n,trials,seed,hist,sampleMean:sum/trials,hits,sample,probs:Array.from({length:n},(_,i)=>STATS[stat].prob(n,i)),...exactMoments(stat,n)};
}

// ---------- pairwise versus mutual independence (App. C.2) ----------
/** Outcomes are the cells (row, column) of an m × m grid, all equally likely; an event is a set of cell indices. */
export const cell=(m,row,col)=>row*m+col;
const grid=(m,f)=>{const s=[];for(let r=1;r<=m;r++)for(let c=1;c<=m;c++)if(f(r,c))s.push(cell(m,r-1,c-1));return s;};
/** Presets: rows and columns are numbered from 1. All are original. */
export const INDEPENDENCE_PRESETS={
 'mod-3':{label:'3 × 3: row 1, column 1, row + column ≡ 2 (mod 3)',m:3,events:{A:grid(3,r=>r===1),B:grid(3,(r,c)=>c===1),C:grid(3,(r,c)=>(r+c)%3===2)}},
 'mutual':{label:'4 × 4: rows 1–2, columns 1–2, odd rows',m:4,events:{A:grid(4,r=>r<=2),B:grid(4,(r,c)=>c<=2),C:grid(4,r=>r%2===1)}},
 'triple-only':{label:'4 × 4: the triple product holds, a pair fails',m:4,events:{A:grid(4,r=>r<=2),B:grid(4,r=>r<=2),C:grid(4,(r,c)=>(r<=2&&c===1)||(r>=3&&c>=2))}},
};
export function analyzeEvents(m,events){
 if(m!==3&&m!==4)throw new RangeError('grid size must be 3 or 4');
 const N=m*m,sets={};
 for(const k of ['A','B','C']){const s=new Set(events[k]??[]);for(const x of s)if(!Number.isInteger(x)||x<0||x>=N)throw new RangeError('cell outside the grid');sets[k]=s;}
 const pr=s=>Q(s.size,N),both=(a,b)=>new Set([...a].filter(x=>b.has(x)));
 const p={A:pr(sets.A),B:pr(sets.B),C:pr(sets.C)};
 const pairs=[['A','B'],['A','C'],['B','C']].map(([x,y])=>{const joint=pr(both(sets[x],sets[y])),product=mul(p[x],p[y]);return {pair:x+y,joint,product,independent:eq(joint,product)};});
 const tj=pr(both(both(sets.A,sets.B),sets.C)),tp=mul(mul(p.A,p.B),p.C);
 const pairwise=pairs.every(x=>x.independent),tripleHolds=eq(tj,tp);
 return {N,p,pairs,triple:{joint:tj,product:tp,holds:tripleHolds},pairwise,mutual:pairwise&&tripleHolds,sizes:{A:sets.A.size,B:sets.B.size,C:sets.C.size}};
}
const pairList=a=>{const x=a.pairs.filter(p=>!p.independent).map(p=>p.pair[0]+' and '+p.pair[1]);return x.length<2?x[0]:x.slice(0,-1).join('; ')+'; and '+x.at(-1);};
export function verdict(a){
 if(a.mutual)return 'Mutually independent: all three pairs and the triple factor.';
 if(a.pairwise)return 'Pairwise independent but not mutually independent: every pair factors, the triple does not.';
 if(a.triple.holds)return 'Not independent: the triple product holds, but these pairs do not factor: '+pairList(a)+'.';
 return 'Not independent: the triple does not factor, and neither do these pairs: '+pairList(a)+'.';
}

// ---------- the running-best analysis (§5.2 style) ----------
/** Expected cost of scanning n readings in uniformly random order: every reading costs cRead, every new best cWrite. */
export function runningBestCost(n,cRead,cWrite){
 if(!Number.isInteger(n)||n<1)throw new RangeError('n must be a positive integer');
 const h=harmonic(n);return {updates:h,expected:add(Q(BigInt(n)*BigInt(cRead)),mul(Q(cWrite),h)),worst:BigInt(n)*BigInt(cRead+cWrite),best:BigInt(n)*BigInt(cRead)+BigInt(cWrite)};
}

// ---------- practice generator ----------
const S=SYMBOLS;
const pickFrom=(r,a)=>a[randInt(r,a.length)];
const between=(r,lo,hi)=>lo+randInt(r,hi-lo+1);
const KINDS=[
 r=>{// counting: one of the four models
  const n=between(r,5,11),k=between(r,2,4),model=randInt(r,4),ordered=model<2,repetition=model%2===0;
  const text=[
   `How many ${k}-symbol codes can be written over an alphabet of ${n} symbols, if symbols may repeat?`,
   `In how many ways can ${k} of ${n} distinct test jobs be placed, in order, into the first ${k} slots of a run queue?`,
   `How many ways are there to load ${k} identical tokens into ${n} distinguishable registers (any register may take several)?`,
   `How many ${k}-element subsets does a set of ${n} servers have?`][model];
  const c=countSelections(n,k,ordered,repetition);
  return {topic:'counting',prompt:text,answer:Q(c.count),explain:`This is a count of ${c.name}: ${c.formula} with n = ${n}, k = ${k}, which is ${c.count}.`};
 },
 r=>{// probability that a random k-subset contains two named elements
  const n=between(r,6,12),k=between(r,2,Math.min(5,n-1));
  const ans=Q(binom(n-2,k-2),binom(n,k));
  return {topic:'probability',prompt:`A ${k}-element subset of {1, …, ${n}} is chosen uniformly at random. What is ${S.Pr}{both 1 and 2 are in it}?`,answer:ans,
   explain:`Favourable subsets contain 1 and 2 and ${k-2} of the other ${n-2} elements: ${S.binom(n-2,k-2)}/${S.binom(n,k)} = ${binom(n-2,k-2)}/${binom(n,k)} = ${fmtQ(ans)}, which equals k(k − 1)/(n(n − 1)).`};
 },
 r=>{// exactly j ones in a random bit string
  const L=between(r,4,9),j=between(r,1,L-1),ans=Q(binom(L,j),2n**BigInt(L));
  return {topic:'probability',prompt:`Each of the 2^${L} bit strings of length ${L} is equally likely. What is the probability that the string has exactly ${j} ones?`,answer:ans,
   explain:`Choose the positions of the ones: ${S.binom(L,j)} = ${binom(L,j)} strings out of ${2n**BigInt(L)}, so ${fmtQ(ans)}.`};
 },
 r=>{// Bayes
  const prior=Q(pickFrom(r,[1,2,3,4,5]),100),hit=Q(pickFrom(r,[17,18,19]),20),fa=Q(pickFrom(r,[1,2,3]),pickFrom(r,[20,25,50]));
  const flagged=add(mul(prior,hit),mul(sub(Q(1),prior),fa)),ans=div(mul(prior,hit),flagged);
  return {topic:'probability',prompt:`A built-in self-test checks memory modules. A fraction ${fmtQ(prior)} of modules is faulty; the test flags a faulty module with probability ${fmtQ(hit)} and a sound one with probability ${fmtQ(fa)}. Given that a module is flagged, what is the probability that it is faulty?`,answer:ans,
   explain:`Bayes: ${S.Pr}{F | flag} = ${S.Pr}{F}${S.Pr}{flag | F}/${S.Pr}{flag}, with ${S.Pr}{flag} = ${fmtQ(prior)}·${fmtQ(hit)} + ${fmtQ(sub(Q(1),prior))}·${fmtQ(fa)} = ${fmtQ(flagged)}. The answer is ${fmtQ(ans)}.`};
 },
 r=>{// peaks of a random permutation
  const n=between(r,5,14),ans=Q(n-2,3);
  return {topic:'indicators',prompt:`A permutation of 1, …, ${n} is chosen uniformly at random. A position i with 1 < i < ${n} is a peak if its value exceeds both neighbours. What is the expected number of peaks?`,answer:ans,
   explain:`Let X_i = ${S.I}{position i is a peak}. Among the three values at i − 1, i, i + 1, each is equally likely to be the largest, so ${S.E}[X_i] = 1/3. Linearity over the ${n-2} interior positions gives ${fmtQ(ans)}; the X_i are dependent, which does not matter.`};
 },
 r=>{// successions
  const n=between(r,4,15),ans=Q(n-1,n);
  return {topic:'indicators',prompt:`A permutation π of 1, …, ${n} is chosen uniformly at random. What is the expected number of positions i < ${n} with π(i + 1) = π(i) + 1?`,answer:ans,
   explain:`For each i, the pair (π(i), π(i + 1)) is equally likely to be any of the ${n}·${n-1} ordered pairs of distinct values, and ${n-1} of them have the form (v, v + 1). So each indicator has expectation 1/${n}, and the ${n-1} positions give ${fmtQ(ans)}.`};
 },
 r=>{// small elements in a random subset
  const n=between(r,8,16),k=between(r,2,n-2),m=between(r,2,n-2),ans=Q(k*m,n);
  return {topic:'indicators',prompt:`A ${k}-element subset of {1, …, ${n}} is chosen uniformly at random. What is the expected number of its elements that are at most ${m}?`,answer:ans,
   explain:`For each j ≤ ${m}, ${S.Pr}{j is chosen} = ${S.binom(n-1,k-1)}/${S.binom(n,k)} = ${k}/${n}. Summing ${m} indicators gives ${k}·${m}/${n} = ${fmtQ(ans)}.`};
 },
 r=>{// variance of a sum of independent indicators
  const n=between(r,6,40),p=Q(pickFrom(r,[1,1,2,3]),pickFrom(r,[5,8,10])),ans=mul(Q(n),mul(p,sub(Q(1),p)));
  return {topic:'variance',prompt:`Each of ${n} links fails independently with probability ${fmtQ(p)}. Let X be the number of failed links. What is ${S.Var}[X]?`,answer:ans,
   explain:`X is a sum of ${n} independent indicators, each with variance p(1 − p). Independence (pairwise is enough) lets the variances add: ${n}·${fmtQ(p)}·${fmtQ(sub(Q(1),p))} = ${fmtQ(ans)}.`};
 },
 r=>{// new bests among the first m readings
  const m=between(r,3,8),ans=harmonic(m);
  return {topic:'indicators',prompt:`Distinct readings arrive in uniformly random order. What is the expected number of times the stored best value is written while the first ${m} readings are scanned (the first reading is always written)?`,answer:ans,
   explain:`Reading i is a new best with probability 1/i, so the expectation is ${S.H}_${m} = 1 + 1/2 + … + 1/${m} = ${fmtQ(ans)}.`};
 },
];
export const PRACTICE_KINDS=KINDS.length;
/** Problem kinds by practice topic, for the topic filter. */
export const PRACTICE_TOPICS={counting:[0],probability:[1,2,3],expectation:[4,5,6,7,8]};
/** The practice problem numbered `seed` within a topic ('any' or a key of PRACTICE_TOPICS). */
export function practiceProblem(seed,topic='any'){
 if(topic==='any')return makeProblem(seed);
 const kinds=PRACTICE_TOPICS[topic];if(!kinds)throw new RangeError('unknown practice topic');
 return makeProblem(seed,kinds[randInt(rng(seed*7+3),kinds.length)]);
}
/** A practice problem from a seed; `kind` (0..PRACTICE_KINDS − 1) may be fixed, otherwise it is drawn too. */
export function makeProblem(seed,kind){
 if(!Number.isInteger(seed)||seed<1)throw new RangeError('seed must be a positive integer');
 const r=rng(seed),k=Number.isInteger(kind)?kind:randInt(r,KINDS.length);
 if(k<0||k>=KINDS.length)throw new RangeError('unknown problem kind');
 return {seed,kind:k,...KINDS[k](r)};
}
/** Grades a typed answer against the exact rational. */
export function gradeAnswer(problem,text){
 const v=parseQ(text);
 if(!v)return {status:'invalid',message:'Enter an integer, a fraction such as 7/12, or a decimal.'};
 if(eq(v,problem.answer))return {status:'correct',message:`Correct: ${fmtQ(problem.answer)}.`};
 if(problem.answer.q!==1n&&Math.abs(toNumber(v)-toNumber(problem.answer))<=5e-4*Math.max(1,Math.abs(toNumber(problem.answer))))return {status:'close',message:'Close, but not exact: give the answer as a fraction.'};
 return {status:'wrong',message:'Not yet. Try again, or show the solution.'};
}
