// Counting, probability and indicator random variables: the engine is checked against independent brute-force
// oracles written here (enumeration of tuples, subsets, bit strings and permutations), and the page against the engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../site/visualizations/probability-engine.js';

// ---- independent oracles ----
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
const frac=(a,b)=>{const d=gcd(a,b);return b/d===1?String(a/d):`${a/d}/${b/d}`;};
const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(p=>[x,...p]));
const permCache=new Map(),allPerms=n=>{if(!permCache.has(n))permCache.set(n,perms(Array.from({length:n},(_,i)=>i+1)));return permCache.get(n);};
const range=n=>Array.from({length:n},(_,i)=>i+1);
function tuples(n,k){const out=[];const go=t=>{if(t.length===k){out.push(t);return;}for(let i=0;i<n;i++)go([...t,i]);};go([]);return out;}
function subsets(n,k){const out=[];const go=(start,t)=>{if(t.length===k){out.push(t);return;}for(let i=start;i<=n;i++)go(i+1,[...t,i]);};go(1,[]);return out;}
const fixedCount=p=>p.filter((v,i)=>v===i+1).length;
const maximaCount=p=>{let best=-Infinity,c=0;for(const v of p)if(v>best){best=v;c++;}return c;};
const harmonicFloat=n=>range(n).reduce((s,i)=>s+1/i,0);
/** Brute-force count of the four selection models by listing all k-tuples. */
function bruteCount(n,k,ordered,repetition){
 const keep=tuples(n,k).filter(t=>repetition||new Set(t).size===t.length);
 return ordered?keep.length:new Set(keep.map(t=>[...t].sort((a,b)=>a-b).join())).size;
}

test('exact rationals: normal form, arithmetic and parsing',()=>{
 assert.deepEqual(E.Q(6,-8),E.Q(-3,4));assert.equal(E.fmtQ(E.Q(10,5)),'2');
 assert.equal(E.fmtQ(E.add(E.Q(1,6),E.Q(1,3))),'1/2');assert.equal(E.fmtQ(E.div(E.Q(9,400),E.Q(57,800))),'6/19');
 assert.ok(E.eq(E.parseQ(' 2/4 '),E.Q(1,2)));assert.ok(E.eq(E.parseQ('0.125'),E.Q(1,8)));assert.ok(E.eq(E.parseQ('−3'),E.Q(-3)));
 for(const bad of ['','abc','1/0','1/2/3','e'])assert.equal(E.parseQ(bad),null,bad);
 assert.throws(()=>E.Q(1,0));
});

test('the four counting models agree with enumeration of all k-tuples',()=>{
 for(let n=1;n<=6;n++)for(let k=0;k<=4;k++)for(const ordered of [true,false])for(const repetition of [true,false]){
  const c=E.countSelections(n,k,ordered,repetition).count;
  assert.equal(Number(c),bruteCount(n,k,ordered,repetition),`n=${n} k=${k} ${ordered} ${repetition}`);
  const listed=E.listSelections(n,k,ordered,repetition,10000);
  assert.equal(listed.length,Number(c));assert.equal(new Set(listed).size,listed.length);
 }
 assert.equal(E.countSelections(30,15,false,false).count,155117520n);
 assert.equal(E.countSelections(30,30,true,true).count,30n**30n);
 assert.deepEqual(E.listSelections(6,3,false,false,3),['{a, b, c}','{a, b, d}','{a, b, e}']);
 assert.deepEqual(E.listSelections(3,2,true,false),['ab','ac','ba','bc','ca','cb']);
 assert.throws(()=>E.countSelections(0,1,true,true));assert.throws(()=>E.countSelections(5,31,true,true));assert.throws(()=>E.countSelections(5,1.5,true,true));
});

test('binomial bounds (n/k)^k ≤ C(n,k) ≤ n^k/k! ≤ (en/k)^k hold for every 1 ≤ k ≤ n ≤ 30',()=>{
 for(let n=1;n<=30;n++){let c=1;for(let k=1;k<=n;k++){c=c*(n-k+1)/k;const b=E.binomialBounds(n,k);
  assert.equal(Number(b.value),Math.round(c));
  assert.ok(b.lower<=Number(b.value)*(1+1e-12)&&Number(b.value)<=b.middle*(1+1e-12)&&b.middle<=b.upper,`${n},${k}`);}}
 const b=E.binomialBounds(9,4);
 assert.equal(b.lower.toFixed(1),'25.6');assert.equal(b.middle.toFixed(1),'273.4');assert.equal(b.upper.toFixed(1),'1399.3');
 assert.throws(()=>E.binomialBounds(4,0));assert.throws(()=>E.binomialBounds(4,5));
});

test('exact distributions of fixed points and left-to-right maxima match enumeration of all permutations',()=>{
 for(let n=1;n<=7;n++){
  const all=perms(range(n));
  for(const [stat,f] of [['fixed',fixedCount],['records',maximaCount]]){
   const want=Array(n+1).fill(0);for(const p of all)want[f(p)]++;
   assert.deepEqual(E.exactCounts(stat,n).map(Number),want,stat+' '+n);
   const m=E.exactMoments(stat,n),mean=all.reduce((s,p)=>s+f(p),0)/all.length,sq=all.reduce((s,p)=>s+f(p)**2,0)/all.length;
   assert.ok(Math.abs(E.toNumber(m.mean)-mean)<1e-12&&Math.abs(E.toNumber(m.variance)-(sq-mean*mean))<1e-12,stat+' '+n);
  }
  assert.equal(E.fmtQ(E.exactMoments('fixed',n).mean),'1');
  if(n>=2)assert.equal(E.fmtQ(E.exactMoments('fixed',n).variance),'1');
  assert.ok(E.eq(E.exactMoments('records',n).mean,E.harmonic(n)));
  assert.ok(E.eq(E.exactMoments('records',n).variance,E.sub(E.harmonic(n),E.harmonic(n,2))));
  // per-position indicator probabilities
  for(let i=0;i<n;i++){
   assert.equal(E.fmtQ(E.STATS.fixed.prob(n,i)),frac(all.filter(p=>p[i]===i+1).length,all.length));
   assert.equal(E.fmtQ(E.STATS.records.prob(n,i)),frac(all.filter(p=>p.slice(0,i).every(x=>x<p[i])).length,all.length));
  }
 }
 assert.equal(E.fmtQ(E.harmonic(12)),'86021/27720');
});

test('seeded simulation: reproducible, consistent tallies, and close to the exact values',()=>{
 const a=E.simulate('fixed',8,2000,4177),b=E.simulate('fixed',8,2000,4177);
 assert.deepEqual(a.hist,b.hist);assert.deepEqual(a.sample,b.sample);
 assert.notDeepEqual(E.simulate('fixed',8,2000,4178).hist,a.hist);
 assert.equal(a.hist.reduce((s,x)=>s+x,0),2000);
 assert.equal(a.sampleMean,a.hist.reduce((s,h,j)=>s+h*j,0)/2000);
 assert.equal(a.hits.reduce((s,x)=>s+x,0),a.hist.reduce((s,h,j)=>s+h*j,0),'indicator hits add up to the counts');
 assert.deepEqual([...a.sample.perm].sort((x,y)=>x-y),range(8));
 for(const [stat,mean] of [['fixed',1],['records',harmonicFloat(10)]]){
  const r=E.simulate(stat,10,20000,99);assert.ok(Math.abs(r.sampleMean-mean)<0.05,stat+' '+r.sampleMean);
  r.hits.forEach((h,i)=>assert.ok(Math.abs(h/20000-E.toNumber(r.probs[i]))<0.02,stat+' position '+(i+1)));
 }
 // uniformity of the shuffle on 3 items
 const r=E.rng(7),seen=new Map();for(let t=0;t<60000;t++){const k=E.randomPermutation(3,r).join('');seen.set(k,(seen.get(k)??0)+1);}
 assert.equal(seen.size,6);for(const c of seen.values())assert.ok(Math.abs(c-10000)<500,String(c));
 for(const bad of [['fixed',1,100,1],['fixed',13,100,1],['fixed',5,5,1],['fixed',5,100,0],['other',5,100,1]])assert.throws(()=>E.simulate(...bad),String(bad));
});

test('independence presets and edited events: verdicts match a direct count',()=>{
 const check=(m,ev)=>{
  const N=m*m,cnt=f=>[...Array(N).keys()].filter(f).length,inn=(k,x)=>ev[k].includes(x);
  const p=k=>cnt(x=>inn(k,x))/N,joint=ks=>cnt(x=>ks.every(k=>inn(k,x)))/N,close=(x,y)=>Math.abs(x-y)<1e-12;
  const pairs=[['A','B'],['A','C'],['B','C']].map(ks=>close(joint(ks),p(ks[0])*p(ks[1])));
  const triple=close(joint(['A','B','C']),p('A')*p('B')*p('C'));
  return {pairwise:pairs.every(Boolean),triple,pairs};
 };
 const expected={'mod-3':{pairwise:true,triple:false},'mutual':{pairwise:true,triple:true},'triple-only':{pairwise:false,triple:true}};
 for(const [key,pr] of Object.entries(E.INDEPENDENCE_PRESETS)){
  const a=E.analyzeEvents(pr.m,pr.events),o=check(pr.m,pr.events);
  assert.equal(a.pairwise,o.pairwise,key);assert.equal(a.triple.holds,o.triple,key);assert.equal(a.mutual,o.pairwise&&o.triple,key);
  assert.equal(a.pairwise,expected[key].pairwise,key);assert.equal(a.triple.holds,expected[key].triple,key);
  assert.deepEqual(a.pairs.map(x=>x.independent),o.pairs,key);
 }
 assert.equal(E.verdict(E.analyzeEvents(3,E.INDEPENDENCE_PRESETS['mod-3'].events)),'Pairwise independent but not mutually independent: every pair factors, the triple does not.');
 // random edits on both grid sizes
 const r=E.rng(11);
 for(let t=0;t<300;t++){const m=t%2?3:4,ev={};for(const k of ['A','B','C'])ev[k]=[...Array(m*m).keys()].filter(()=>r()<0.5);
  const a=E.analyzeEvents(m,ev),o=check(m,ev);assert.equal(a.pairwise,o.pairwise);assert.equal(a.triple.holds,o.triple);}
 // empty or full events are independent of everything
 assert.equal(E.analyzeEvents(3,{A:[],B:[0,1,2],C:[...Array(9).keys()]}).mutual,true);
 assert.throws(()=>E.analyzeEvents(5,{A:[],B:[],C:[]}));assert.throws(()=>E.analyzeEvents(3,{A:[9],B:[],C:[]}));
});

test('running best: expected cost with H_n, worst and best case',()=>{
 const c=E.runningBestCost(12,1,20);
 assert.equal(E.fmtQ(c.updates),'86021/27720');assert.equal(E.fmtQ(c.expected),'102653/1386');assert.equal(c.worst,252n);assert.equal(c.best,32n);
 for(let n=1;n<=200;n++){const h=E.toNumber(E.harmonic(n));assert.ok(Math.log(n+1)<=h+1e-12&&h<=Math.log(n)+1+1e-12,String(n));}
});

/** Independent solution of a practice problem from its prompt text, by enumeration where feasible. */
function solve(p){
 const nums=(p.prompt.match(/-?\d+(?:\/\d+)?/g)??[]).map(s=>s.includes('/')?s.split('/').map(Number).reduce((a,b)=>a/b):Number(s));
 switch(p.kind){
  case 0:{const [k,n]=nums;const ordered=/codes|in order/.test(p.prompt),rep=/may repeat|several/.test(p.prompt);return bruteCount(n,k,ordered,rep);}
  case 1:{const [k,,n]=nums;const all=subsets(n,k);return all.filter(s=>s.includes(1)&&s.includes(2)).length/all.length;}
  case 2:{const L=nums[1],j=nums[3];let c=0;for(let m=0;m<1<<L;m++)if(m.toString(2).split('').filter(x=>x==='1').length===j)c++;return c/2**L;}
  case 3:{const [prior,hit,fa]=nums;return prior*hit/(prior*hit+(1-prior)*fa);}
  case 4:{const n=nums[1];if(n>8)return (n-2)/3;const all=allPerms(n);return all.reduce((s,q)=>s+q.filter((v,i)=>i>0&&i<n-1&&v>q[i-1]&&v>q[i+1]).length,0)/all.length;}
  case 5:{const n=nums[1];if(n>8)return (n-1)/n;const all=allPerms(n);return all.reduce((s,q)=>s+q.filter((v,i)=>i<n-1&&q[i+1]===v+1).length,0)/all.length;}
  case 6:{const [k,,n,m]=nums;const all=subsets(n,k);return all.reduce((s,t)=>s+t.filter(x=>x<=m).length,0)/all.length;}
  case 7:{const [n,p0]=nums;let mean=0,sq=0,c=1;for(let j=0;j<=n;j++){if(j)c=c*(n-j+1)/j;const w=c*p0**j*(1-p0)**(n-j);mean+=j*w;sq+=j*j*w;}return sq-mean*mean;}
  case 8:{const m=nums[0];const all=allPerms(m);return all.reduce((s,q)=>s+maximaCount(q),0)/all.length;}
 }
 throw new Error('unknown kind');
}

test('practice problems: every kind, many seeds, answers confirmed independently',()=>{
 const kinds=new Set();
 for(let seed=1;seed<=400;seed++){
  const p=E.practiceProblem(seed);kinds.add(p.kind);
  assert.ok(p.prompt.length>20&&p.explain.length>20,String(seed));
  const want=solve(p),got=E.toNumber(p.answer);
  assert.ok(Math.abs(got-want)<=1e-9*Math.max(1,Math.abs(want)),`seed ${seed}, kind ${p.kind}: ${E.fmtQ(p.answer)} vs ${want}: ${p.prompt}`);
  assert.equal(E.gradeAnswer(p,E.fmtQ(p.answer)).status,'correct');
  assert.equal(E.gradeAnswer(p,`${p.answer.p*3n}/${p.answer.q*3n}`).status,'correct');
  assert.equal(E.gradeAnswer(p,E.fmtQ(E.add(p.answer,E.Q(1)))).status,'wrong');
 }
 assert.equal(kinds.size,E.PRACTICE_KINDS);
 for(const [topic,list] of Object.entries(E.PRACTICE_TOPICS))for(let seed=1;seed<=40;seed++)assert.ok(list.includes(E.practiceProblem(seed,topic).kind),topic);
 assert.equal(E.practiceProblem(5,'counting').kind,0);
 const p=E.makeProblem(3,4);
 assert.equal(E.gradeAnswer(p,'abc').status,'invalid');
 assert.equal(E.gradeAnswer({answer:E.Q(1,3)},'0.33333').status,'close');assert.equal(E.gradeAnswer({answer:E.Q(1,3)},'1/3').status,'correct');
 assert.throws(()=>E.makeProblem(0));assert.throws(()=>E.makeProblem(1,99));assert.throws(()=>E.practiceProblem(1,'other'));
});

// ---- the page ----
const page=readFileSync(new URL('../site/visualizations/probability.html',import.meta.url),'utf8');
const body=page.replace(/<script[\s\S]*?<\/script>/g,'');
const visible=body.replace(/<style[\s\S]*?<\/style>/g,' ').replace(/<[^>]+>/g,' ').replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&amp;/g,'&').replace(/\s+/g,' ');
const script=page.match(/<script type="module">([\s\S]*?)<\/script>/)[1];

test('page: every control and readout id exists once, and every control is labelled',()=>{
 const ids=['count-n','count-k','count-order','count-rep','count-reset','count-model','count-value','count-bounds','count-status','count-list','count-figure',
  'ind-preset','ind-event','ind-clear','ind-reset','ind-figure','ind-probs','ind-triple','ind-rows','ind-verdict',
  'lab-stat','lab-n','lab-trials','lab-seed','lab-run','lab-reset','lab-exact','lab-var','lab-mean','lab-status','lab-figure','lab-sample','lab-rows',
  'practice-topic','practice-seed','practice-new','practice-reset','practice-prompt','practice-answer','practice-check','practice-show','practice-feedback','practice-solution'];
 for(const id of ids){assert.equal(body.split(`id="${id}"`).length-1,1,id);assert.ok(script.includes(`'${id}'`)||script.includes(`'lab-'+k`)||/-(figure|rows)$/.test(id),id+' is used by the controller');}
 for(const m of body.matchAll(/<(input|select)\b[^>]*\bid="([^"]+)"/g))assert.ok(body.includes(`<label for="${m[2]}"`),m[2]+' has a label');
 for(const m of body.matchAll(/<svg\b[^>]*>([\s\S]*?)<\/svg>/g))assert.match(m[1],/<title\b/);
 for(const id of ['count-status','ind-verdict','lab-status','practice-feedback'])assert.match(body,new RegExp(`id="${id}" role="status"`));
 // Reset buttons sit in an .actions row, never inside a .controls grid
 for(const m of body.matchAll(/<div class="controls">([\s\S]*?)<\/div><\/div>\s*<div class="actions">/g))assert.doesNotMatch(m[1],/<button/);
 assert.match(page,/<main id="main" class="lab" data-basis="syllabus-open-sources">/);
});

test('page: markup defaults match the controller defaults and the engine limits',()=>{
 const val=id=>body.match(new RegExp(`id="${id}"[^>]*value="([^"]*)"`))[1],sel=id=>body.match(new RegExp(`<select id="${id}">[\\s\\S]*?<option value="([^"]+)" selected`))[1];
 assert.match(script,new RegExp(`COUNT_DEFAULT=\\{n:${val('count-n')},k:${val('count-k')},order:'${sel('count-order')}',rep:'${sel('count-rep')}'\\}`));
 assert.match(script,new RegExp(`LAB_DEFAULT=\\{stat:'${sel('lab-stat')}',n:${val('lab-n')},trials:${val('lab-trials')},seed:${val('lab-seed')}\\}`));
 assert.match(script,new RegExp(`IND_DEFAULT='${sel('ind-preset')}'`));
 assert.ok(sel('ind-preset') in E.INDEPENDENCE_PRESETS);
 for(const [k,p] of Object.entries(E.INDEPENDENCE_PRESETS))assert.ok(body.includes(`<option value="${k}"${k==='mod-3'?' selected':''}>${p.label.replace(/&/g,'&amp;')}</option>`),k);
 assert.equal(body.match(/id="lab-n"[^>]*min="(\d+)" max="(\d+)"/).slice(1).map(Number).join(),[E.LAB_LIMITS.nMin,E.LAB_LIMITS.nMax].join());
 assert.equal(body.match(/id="count-n"[^>]*max="(\d+)"/)[1],String(E.COUNT_LIMITS.nMax));
});

test('page: worked numbers agree with the engine',()=>{
 const c=E.runningBestCost(12,1,20),b=E.binomialBounds(9,4);
 for(const s of [E.fmtQ(c.updates),E.fmtQ(c.expected),`12·21 = ${c.worst}`,'≈ '+E.toNumber(c.expected).toFixed(2),
  `${b.lower.toFixed(1)} ≤ ${b.value} ≤ ${b.middle.toFixed(1)} ≤ ${b.upper.toFixed(1)}`,
  `9 4 = ${E.countSelections(9,4,true,true).count}`,`9·8·7·6 = ${E.countSelections(9,4,true,false).count}`,`C(12, 4) = ${E.countSelections(9,4,false,true).count}`,
  `= ${E.fmtQ(E.div(E.Q(9,400),E.Q(57,800)))} ≈ 0.32`,'= 57/800'])assert.ok(visible.includes(s),s);
 // the larger element of a random 2-subset of {1, …, 5}: E = 4, Var = 1
 const all=subsets(5,2).map(s=>Math.max(...s)),m=all.reduce((a,x)=>a+x,0)/all.length,v=all.reduce((a,x)=>a+x*x,0)/all.length-m*m;
 assert.equal(m,4);assert.equal(v,1);assert.ok(visible.includes('= 4, E[X 2 ] = (4·1 + 9·2 + 16·3 + 25·4)/10 = 17, and Var[X] = 17 − 4 2 = 1'));
});

test('page: citations, free references, portal links and notation in one place',()=>{
 for(const s of ['CLRS 3e App. C.1','App. C.2','App. C.3','§5.2','Lemma 5.1','Free references'])assert.ok(visible.includes(s),s);
 for(const url of ['https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/',
  ...['combinatorics','binomial-theorem','probability-axioms','conditional-probability','expectation','indicator-random-variables'].map(id=>`https://rhhanson-umd.github.io/math/${id}/`)])assert.ok(page.includes(`href="${url}"`),url);
 assert.ok(page.includes('href="./foundations.html#randomized-quick"'));
 const conventions=body.match(/<p class="fine notation" id="conventions">([\s\S]*?)<\/p>/)[1];
 for(const s of [`${E.SYMBOLS.Pr}{A}`,`${E.SYMBOLS.E}[X]`,`${E.SYMBOLS.Var}[X]`,`${E.SYMBOLS.I}{A}`,E.SYMBOLS.binom('n','k'),`${E.SYMBOLS.H}<sub>n</sub>`])assert.ok(conventions.includes(s),s);
 assert.ok(script.includes('S=SYMBOLS'),'generated text takes its symbols from SYMBOLS');
});

test('page: neutral wording, no dates and no restricted file types',()=>{
 assert.doesNotMatch(visible,/\b(the course|the instructor|in class|in lecture|lectures?|lecture notes|slides|syllabus|homework|HW\d*|exams?|recitations?|transcripts?|the board)\b/i);
 assert.doesNotMatch(page,/\b20\d\d-\d\d-\d\d\b|\.(pdf|pptx?|docx?)\b/i);
 assert.doesNotMatch(page,/<img\b|<canvas\b/);
});
