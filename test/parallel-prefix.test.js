import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {treeScan,concurrentReads,doublingScan,costs,roundProfile,schedule,serialWork,listRank,pack,parseList,makeProblem,grade,PRACTICE_KINDS,OPERATORS} from '../site/visualizations/parallel-prefix-engine.js';

// Independent oracles: serial loops written from the definitions, not from the engine.
const serialScan=(a,f)=>{const out=[];a.forEach((x,i)=>out.push(i?f(out[i-1],x):x));return out;};
const segScan=(a,flags)=>{const out=[];a.forEach((x,i)=>out.push(i&&!flags[i]?out[i-1]+x:x));return out;};
const walkRanks=order=>{const r=Array(order.length);order.forEach((p,j)=>{r[p-1]=order.length-1-j;});return r;};
let state=20261;const rnd=m=>{state=(Math.imul(state,1103515245)+12345)>>>0;return state%m;};
const randArray=n=>Array.from({length:n},()=>rnd(31)-12);
const perm=n=>{const a=Array.from({length:n},(_,i)=>i+1);for(let i=n-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};

test('default tree instance: hand-checked block sums and prefixes',()=>{
 const r=treeScan([5,3,-2,6,4,1,7,2]);
 assert.deepEqual(r.B[1],[8,4,5,9]);assert.deepEqual(r.B[2],[12,14]);assert.deepEqual(r.B[3],[26]);
 assert.deepEqual(r.C[2],[12,26]);assert.deepEqual(r.C[1],[8,12,17,26]);
 assert.deepEqual(r.prefix,[5,8,6,12,16,17,24,26]);
 assert.equal(r.work,30);assert.equal(r.time,8);
 assert.deepEqual(r.rounds.map(x=>x.ops),[8,4,2,1,1,2,4,8]);
});

test('tree scan equals the serial scan for sum and max, n = 1 … 64, with W = 4n − 2 and T = 2 log n + 2 or 3 log n + 2',()=>{
 for(let k=0;k<=6;k++)for(let t=0;t<6;t++){
  const n=2**k,a=randArray(n);
  for(const erew of [false,true]){
   const s=treeScan(a,{erew}),m=treeScan(a,{op:'max',erew});
   assert.deepEqual(s.prefix,serialScan(a,(x,y)=>x+y));assert.deepEqual(m.prefix,serialScan(a,Math.max));
   assert.equal(s.work,4*n-2);assert.equal(s.time,erew?3*k+2:2*k+2);
   assert.equal(s.rounds.at(-1).work,s.work);
   for(let h=0;h<=k;h++)for(let i=1;i<=n>>h;i++){
    const block=a.slice((i-1)*2**h,i*2**h).reduce((x,y)=>x+y,0),pre=a.slice(0,i*2**h).reduce((x,y)=>x+y,0);
    assert.equal(s.B[h][i-1],block);assert.equal(s.C[h][i-1],pre);
   }
  }
 }
});

test('the plain downsweep has concurrent reads for n ≥ 4; the EREW split has none in any round',()=>{
 for(let k=0;k<=6;k++){
  const a=randArray(2**k),plain=treeScan(a),split=treeScan(a,{erew:true});
  assert.ok(split.rounds.every(r=>concurrentReads(r).length===0),'k = '+k);
  assert.equal(plain.rounds.some(r=>concurrentReads(r).length>0),k>=2,'k = '+k);
  for(const r of plain.rounds){const w=r.nodes.map(x=>x.join(','));assert.equal(new Set(w).size,w.length,'exclusive writes');}
 }
 assert.deepEqual(concurrentReads(treeScan([1,2,3,4]).rounds[5]),['C1,1']);
});

test('segmented sum restarts at every flag and matches a serial oracle; the pair operator is associative',()=>{
 for(let t=0;t<40;t++){
  const n=2**(1+rnd(5)),a=randArray(n),f=Array.from({length:n},(_,i)=>i===0||rnd(3)===0?1:0);
  assert.deepEqual(treeScan(a,{op:'segsum',flags:f}).prefix.map(p=>p.x),segScan(a,f));
 }
 const c=OPERATORS.segsum.combine,pairs=[];for(const f of [0,1])for(const x of [-2,3])pairs.push({f,x});
 for(const p of pairs)for(const q of pairs)for(const r of pairs)assert.deepEqual(c(c(p,q),r),c(p,c(q,r)));
 assert.notDeepEqual(c({f:1,x:1},{f:0,x:2}),c({f:0,x:2},{f:1,x:1}),'not commutative');
});

test('doubling scan: n log n + 1 work, log n + 1 rounds, correct prefixes; costs and round profiles agree',()=>{
 for(let k=0;k<=6;k++){
  const n=2**k,a=randArray(n),d=doublingScan(a),c=costs(k);
  assert.deepEqual(d.prefix,serialScan(a,(x,y)=>x+y));
  assert.equal(d.work,k*n+1);assert.equal(d.time,k+1);
  assert.deepEqual(c.doubling,{work:d.work,time:d.time});
  const t=treeScan(a),e=treeScan(a,{erew:true});
  assert.deepEqual(roundProfile('tree',k),t.rounds.map(r=>r.ops));assert.deepEqual(roundProfile('treeErew',k),e.rounds.map(r=>r.ops));
  assert.deepEqual(roundProfile('doubling',k),d.rounds.map(r=>r.ops));
  assert.deepEqual(c.tree,{work:t.work,time:t.time});assert.deepEqual(c.treeErew,{work:e.work,time:e.time});
 }
 assert.deepEqual([3,4].map(k=>[costs(k).doubling.work,costs(k).tree.work]),[[25,30],[65,62]],'crossover between n = 8 and n = 16');
});

test('pointer jumping: default list, the min(2^j, d) invariant, and costs',()=>{
 const L=listRank([4,7,1,6,3,8,2,5]);
 assert.deepEqual(L.ranks,[5,1,3,7,0,4,6,2]);assert.equal(L.jumps,3);assert.equal(L.work,32);assert.equal(L.time,4);
 for(let t=0;t<60;t++){
  const n=1+rnd(20),order=perm(n),r=listRank(order),d=walkRanks(order);
  assert.deepEqual(r.ranks,d);assert.equal(r.jumps,Math.ceil(Math.log2(n)));
  r.rounds.forEach((s,j)=>{
   assert.deepEqual(s.R,d.map(x=>Math.min(2**j,x)));
   s.S.forEach((succ,i)=>{const at=order.indexOf(i+1),m=Math.min(2**j,d[i]);assert.equal(succ,order[at+m]);});
  });
 }
 assert.deepEqual(roundProfile('listRank',4),listRank(perm(16)).rounds.map(()=>16));
});

test('packing is stable and uses prefix counts as target cells',()=>{
 const r=pack([12,5,9,3,8,14,6,10],[0,1,1,0,1,0,0,1]);
 assert.deepEqual(r.prefix,[0,1,2,2,3,3,3,4]);assert.deepEqual(r.output,[5,9,8,10]);
 assert.deepEqual(r.positions,[null,1,2,null,3,null,null,4]);assert.equal(r.work,8*4-2+8);assert.equal(r.time,2*3+3);
 for(let t=0;t<30;t++){const n=2**rnd(6),a=randArray(n),f=a.map(()=>rnd(2));assert.deepEqual(pack(a,f).output,a.filter((_,i)=>f[i]));}
});

test('schedule matches a brute-force step count and stays within W/p + T',()=>{
 const brute=(x,p)=>{let s=0;while(x>0){x-=Math.min(p,x);s++;}return s;};
 for(const alg of ['tree','treeErew','doubling','listRank'])for(let k=0;k<=10;k++)for(const p of [1,2,3,7,32,1000]){
  const xs=roundProfile(alg,k),s=schedule(xs,p);
  assert.equal(s.steps,xs.reduce((a,x)=>a+brute(x,p),0));assert.ok(s.steps<=s.bound+1e-9);assert.ok(s.steps>=s.lower-1e-9);
  if(p===1)assert.equal(s.steps,s.work);
 }
 const d=schedule(roundProfile('tree',10),32);assert.equal(d.work,4094);assert.equal(d.rounds,22);assert.equal(d.steps,32+(16+8+4+2+1+1+1+1+1+1)+1+(1+1+1+1+1+2+4+8+16+32));
 assert.equal(serialWork(10),1023);assert.equal(serialWork(0),1);
});

test('invalid inputs are rejected',()=>{
 for(const bad of [[],[1,2,3],[1.5,2],[NaN,1]])assert.throws(()=>treeScan(bad),RangeError);
 assert.throws(()=>treeScan([1,2],{op:'segsum',flags:[1]}),RangeError);assert.throws(()=>treeScan([1,2],{op:'segsum',flags:[1,2]}),RangeError);
 assert.throws(()=>treeScan([1,2],{op:'xor'}),RangeError);
 for(const bad of [[],[1,1],[0,1],[1,3],[2,3,1,5]])assert.throws(()=>listRank(bad),RangeError);
 assert.throws(()=>schedule([1,2],0),RangeError);assert.throws(()=>schedule([1.5],2),RangeError);
 assert.throws(()=>parseList('1,,2'),RangeError);assert.deepEqual(parseList('3, −1, 4'),[3,-1,4]);
 assert.throws(()=>pack([1,2],[1]),RangeError);assert.throws(()=>roundProfile('other',3),RangeError);
});

test('practice: every generated answer agrees with an independent oracle, and grading accepts only it',()=>{
 for(const kind of PRACTICE_KINDS)for(let seed=1;seed<=60;seed++){
  const p=makeProblem(kind,seed);
  assert.deepEqual(makeProblem(kind,seed),{...p,format:p.format},'deterministic');
  if(kind==='tree'){
   const m=p.prompt.match(/Give ([BC])\((\d),1\)/),h=Number(m[2]),a=p.values;
   const want=Array.from({length:8>>h},(_,i)=>m[1]==='B'?a.slice(i*2**h,(i+1)*2**h).reduce((x,y)=>x+y,0):a.slice(0,(i+1)*2**h).reduce((x,y)=>x+y,0));
   assert.deepEqual(p.answer,want,p.prompt);
  }else if(kind==='rank'){
   const j=Number(p.prompt.match(/after (\d) pointer/)[1]);assert.deepEqual(p.answer,walkRanks(p.order).map(x=>Math.min(2**j,x)));
  }else{
   const n=2**p.k,lg=p.k,xs=[n];for(let h=1;h<=lg;h++)xs.push(n/2**h);xs.push(1);for(let h=lg-1;h>=0;h--)xs.push(n/2**h);
   assert.deepEqual(p.answer,[4*n-2,2*lg+2,xs.reduce((s,x)=>s+Math.ceil(x/p.p),0)]);
  }
  assert.equal(grade(p,p.answer.join(', ')).ok,true);
  assert.equal(grade(p,p.answer.map((x,i)=>i===0?x+1:x).join(',')).ok,false);
  assert.equal(grade(p,p.answer.slice(1).join(',')).ok,false);assert.equal(grade(p,'a, b').ok,false);
 }
});

// ---------- page ----------
const html=readFileSync(new URL('../site/visualizations/parallel-prefix.html',import.meta.url),'utf8');
const script=html.slice(html.indexOf('<script type="module">'));
const markup=html.slice(0,html.indexOf('<script type="module">'));
const value=id=>markup.match(new RegExp(`id="${id}"[^>]*value="([^"]*)"`))[1];

test('page: every control has a label, ids are unique, figures have titles, status lines are announced',()=>{
 const ids=[...markup.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 for(const m of markup.matchAll(/<(input|select)\b[^>]*\bid="([^"]+)"/g))assert.match(markup,new RegExp(`<label for="${m[2]}"`),m[2]);
 for(const id of ['tree-svg','work-svg','list-svg'])assert.match(markup,new RegExp(`<svg id="${id}"[^>]*aria-labelledby="${id}-title"><title id="${id}-title">`),id);
 for(const id of ['tree-status','tree-stats','work-out','pack-out','list-status','list-stats','sched-out','prac-out'])assert.match(markup,new RegExp(`id="${id}"[^>]*role="status"`),id);
 assert.match(markup,/<main id="main" class="lab" data-basis="syllabus-open-sources">/);
 for(const id of ['tree-svg','work-svg','list-svg'])assert.match(markup,new RegExp(`<div class="fig-scroll" tabindex="0" role="region" aria-label="[^"]+"><svg id="${id}"`),id+' sits in a focusable scroll region');
 for(const m of markup.matchAll(/<div class="controls">([\s\S]*?)<\/div>/g))assert.doesNotMatch(m[1],/<button/,'buttons sit in .actions rows');
});

test('page: control defaults match the reset defaults and the engine instances tested above',()=>{
 const D=script.match(/const DEFAULTS=(\{[^}]*\})/)[1];
 const get=k=>D.match(new RegExp(`${k}:('([^']*)'|(\\d+))`)).slice(2).find(x=>x!==undefined);
 assert.equal(value('tree-values'),get('tree'));assert.equal(value('tree-flags'),get('flags'));assert.equal(value('list-order'),get('list'));
 assert.equal(value('pack-values'),get('packValues'));assert.equal(value('pack-flags'),get('packFlags'));
 assert.equal(value('work-k'),get('k'));assert.equal(value('sched-k'),get('sk'));assert.equal(value('sched-p'),get('sp'));
 assert.equal(get('tree'),'5,3,-2,6,4,1,7,2');assert.equal(get('list'),'4,7,1,6,3,8,2,5');
 assert.match(markup,/<option value="sum" selected>/);assert.match(markup,/<option value="list" selected>/);assert.match(markup,/<option value="tree" selected>balanced-tree/);
});

test('page: notation matches the parallel-algorithms page, sources are linked, wording is neutral',()=>{
 const conv=markup.match(/<p class="fine" id="conventions">([\s\S]*?)<\/p>/)[1];
 for(const s of ['1-indexed and written A(i)','assignment is “:=”','log means log₂','n = 2ᵏ','W(n) counts operations','T(n) counts rounds','x(n), d(n) and p(n)','CLRS Ch. 27 uses a different, multithreaded model'])assert.ok(conv.includes(s),s);
 for(const url of ['https://en.wikipedia.org/wiki/Prefix_sum','https://en.wikipedia.org/wiki/Pointer_jumping','https://en.wikipedia.org/wiki/Analysis_of_parallel_algorithms','./parallel-algorithms.html'])assert.ok(markup.includes(`href="${url}"`),url);
 assert.doesNotMatch(markup,/CLRS (?:Section|§)\s*27/);
 assert.ok(markup.includes('G. E. Blelloch, “Prefix Sums and Their Applications” (CMU tech report CMU-CS-90-190, 1990)'),'Blelloch cited as plain text');
 const visible=markup.replace(/<(style|script)\b[\s\S]*?<\/\1>/g,'').replace(/<[^>]+>/g,' ');
 assert.doesNotMatch(visible,/\b(?:the course|the instructor|in class|lecture|slides?|homework|HW|exams?|recitation|transcript)\b/i);
 for(const s of ['4n − 2','2 log n + 2','3 log n + 2','n log n + 1','n(⌈log n⌉ + 1)','O(n log n)'])assert.ok(visible.includes(s),s);
});

test('the parallel-algorithms page links forward to this page',()=>{
 const prev=readFileSync(new URL('../site/visualizations/parallel-algorithms.html',import.meta.url),'utf8');
 const coming=prev.match(/<section class="panel" id="coming-next">([\s\S]*?)<\/section>/)[1];
 assert.match(coming,/href="\.\/parallel-prefix\.html"/);
 assert.match(prev,/Next: <a href="\.\/parallel-prefix\.html" rel="next">/);
});

test('cross-ranking practice agrees with a direct merge', () => {
 const a = [2, 11, 17, 25];
 const b = [5, 8, 19, 23];
 const merged = [...a, ...b].sort((x, y) => x - y);
 const outputPosition = merged.indexOf(a[2]) + 1;
 const crossRank = b.filter(key => key < a[2]).length;
 assert.equal(outputPosition, 3 + crossRank);
 assert.match(markup, new RegExp(`Position ${outputPosition}\\. `));
});
