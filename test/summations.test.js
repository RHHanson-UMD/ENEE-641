// Summations engine (CLRS 3e App. A): every closed form and bound is checked against direct summation written here,
// with BigInt fractions or plain floating point, never against the engine's own formulas.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../site/visualizations/summations-engine.js';

// ---- independent exact fractions: [numerator, denominator] as BigInt ----
const g=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a;};
const norm=([n,d])=>{if(d<0n){n=-n;d=-d;}const k=g(n,d)||1n;return [n/k,d/k];};
const fadd=(x,y)=>norm([x[0]*y[1]+y[0]*x[1],x[1]*y[1]]);
const fmul=(x,y)=>norm([x[0]*y[0],x[1]*y[1]]);
const fpow=(x,e)=>{let r=[1n,1n];for(let i=0;i<e;i++)r=fmul(r,x);return r;};
const fr=s=>{const [n,d='1']=String(s).split('/');return norm([BigInt(n),BigInt(d)]);};
const same=(qv,f,msg)=>assert.deepEqual([qv.n,qv.d],norm(f),msg);
const brute=(m,n,t)=>{let s=[0n,1n];for(let k=m;k<=n;k++)s=fadd(s,t(k));return s;};

test('exact rationals: lowest terms, arithmetic, comparison, parsing',()=>{
 const a=E.q(6,-8);assert.equal(a.toString(),'-3/4');
 assert.equal(E.q(1,3).add(E.q(1,6)).toString(),'1/2');assert.equal(E.q(2,3).mul(E.q(9,4)).toString(),'3/2');
 assert.equal(E.q(2,3).div(E.q(4,9)).toString(),'3/2');assert.equal(E.q(2,3).pow(-2).toString(),'9/4');
 assert.equal(E.q(1,3).cmp(E.q(1,4)),1);assert.ok(E.q(5,10).eq(E.q(1,2)));
 assert.throws(()=>E.q(1,0),RangeError);assert.throws(()=>E.q(1).div(E.q(0)),RangeError);
 assert.equal(E.parseAnswer(' 7 / 12 ').value.toString(),'7/12');assert.equal(E.parseAnswer('−2.375').value.toString(),'-19/8');
 assert.equal(E.parseAnswer('2.375').decimals,3);assert.equal(E.parseAnswer('42').value.toString(),'42');
 for(const bad of ['','abc','1/0','1..2','3/4/5','1e3'])assert.equal(E.parseAnswer(bad),null,bad);
 const huge=E.q(3).pow(900).div(E.q(2).pow(1400));assert.ok(Math.abs(huge.toNumber()/Math.exp(900*Math.log(3)-1400*Math.log(2))-1)<1e-9);
});

test('arithmetic, square and cube sums match direct summation over many ranges',()=>{
 for(let m=0;m<=12;m++)for(let n=m-1;n<=40;n++){
  same(E.arithmeticSum(m,n),brute(m,n,k=>[BigInt(k),1n]),`Σk ${m}..${n}`);
  same(E.squareSum(m,n),brute(m,n,k=>[BigInt(k*k),1n]),`Σk² ${m}..${n}`);
  same(E.cubeSum(m,n),brute(m,n,k=>[BigInt(k**3),1n]),`Σk³ ${m}..${n}`);
 }
 assert.equal(E.arithmeticSum(11,30).toString(),'410');assert.equal(E.cubeSum(1,9).toString(),'2025');
});

test('geometric and differentiated geometric sums: finite forms by direct sums, infinite forms by limits',()=>{
 for(const x of ['3','1/2','2/3','-1/2','1/4','5','3/2','1','-3','7/5'])for(let n=0;n<=12;n++){
  same(E.geometricSum(x,n),brute(0,n,k=>fpow(fr(x),k)),`Σ x^k x=${x} n=${n}`);
  same(E.kxSum(x,n),brute(0,n,k=>fmul([BigInt(k),1n],fpow(fr(x),k))),`Σ k x^k x=${x} n=${n}`);
 }
 for(const x of ['1/4','2/5','3/5','2/7','5/6','3/8','-1/2','9/10']){
  const v=Number(fr(x)[0])/Number(fr(x)[1]);let s=0,t=0;for(let k=0;k<4000;k++){s+=v**k;t+=k*v**k;}
  assert.ok(Math.abs(E.geometricSeries(x).toNumber()-s)<1e-9,x);assert.ok(Math.abs(E.kxSeries(x).toNumber()-t)<1e-8,x);
 }
 assert.equal(E.kxSeries('3/4').toString(),'12');
 for(const x of ['1','-1','2','-3/2'])assert.throws(()=>E.geometricSeries(x),RangeError,x);
 assert.throws(()=>E.kxSeries('1'),RangeError);
});

test('harmonic numbers: exact values and ln(n+1) ≤ H_n ≤ 1 + ln n',()=>{
 assert.equal(E.harmonic(8).toString(),'761/280');assert.equal(E.harmonic(0).toString(),'0');
 for(let n=1;n<=200;n++){const h=E.harmonic(n).toNumber();let s=0;for(let k=n;k>=1;k--)s+=1/k;
  assert.ok(Math.abs(h-s)<1e-12,n);assert.ok(Math.log(n+1)<=h+1e-12&&h<=1+Math.log(n)+1e-12,n);}
});

test('power-geometric series k^p x^k for p = 0…3 against long partial sums',()=>{
 for(let p=0;p<=3;p++)for(const x of ['1/2','1/3','2/5','2/3','3/4','4/5','9/10']){
  const v=Number(fr(x)[0])/Number(fr(x)[1]);let s=0;for(let k=1;k<6000;k++)s+=k**p*v**k;
  const got=E.powerGeometricSeries(p,x).toNumber();assert.ok(Math.abs(got-s)<=1e-9*s,`p=${p} x=${x}: ${got} vs ${s}`);
 }
 assert.throws(()=>E.powerGeometricSeries(4,'1/2'),RangeError);assert.throws(()=>E.powerGeometricSeries(1,'1'),RangeError);
});

test('integral bounds: hand-computed default cases, the theorem on every range, and the peeled 1/k bound',()=>{
 const sq=E.integralBounds('square',3,10);
 assert.equal(sq.sum,380);assert.ok(Math.abs(sq.lower-992/3)<1e-9);assert.ok(Math.abs(sq.upper-1304/3)<1e-9);
 const h=E.integralBounds('recip',1,10);
 assert.equal(h.upper,Infinity);assert.ok(Math.abs(h.peeled-(1+Math.log(10)))<1e-12);assert.ok(Math.abs(h.lower-Math.log(11))<1e-12);
 const d=E.integralBounds('recip',2,9);assert.ok(Math.abs(d.sum-(7129/2520-1))<1e-12);
 assert.ok(Math.abs(d.lower-Math.log(10/2))<1e-12);assert.ok(Math.abs(d.upper-Math.log(9))<1e-12);
 const ln=E.integralBounds('ln',1,6);assert.ok(Math.abs(ln.lower-(6*Math.log(6)-6))<1e-12);assert.ok(Math.abs(ln.sum-Math.log(720))<1e-12);
 const f={recip:x=>1/x,square:x=>x*x,ln:Math.log,sqrt:Math.sqrt,halfpow:x=>2**-x};
 const integ=(fn,a,b)=>{const N=4000,h=(b-a)/N;let s=0;for(let i=0;i<N;i++){const x=a+(i+0.5)*h;s+=fn(x);}return s*h;}; // midpoint rule
 for(const id of Object.keys(f))for(const [m,n] of [[2,2],[2,9],[3,17],[5,40],[1,12]]){
  const r=E.integralBounds(id,m,n);let s=0;for(let k=m;k<=n;k++)s+=f[id](k);
  assert.ok(Math.abs(r.sum-s)<1e-9*Math.max(1,s),`${id} sum`);assert.ok(r.holds,`${id} ${m}..${n}`);
  assert.ok(r.lower<=s+1e-9&&s<=(r.peeled??r.upper)+1e-9,`${id} ${m}..${n} ordering`);
  if(m>1){const inc=E.CURVES[id].increasing;const lo=inc?integ(f[id],m-1,n):integ(f[id],m,n+1),hi=inc?integ(f[id],m,n+1):integ(f[id],m-1,n);
   assert.ok(Math.abs(r.lower-lo)<1e-5*Math.max(1,lo)&&Math.abs(r.upper-hi)<1e-5*Math.max(1,hi),`${id} ${m}..${n} integrals`);}
 }
 for(const bad of [['nope',1,2],['square',0,3],['square',5,4],['square',1,61],['square',1.5,3]])assert.throws(()=>E.integralBounds(...bad),RangeError,String(bad));
});

test('integral figure: bars sit above the curve exactly when they show the lower bound',()=>{
 for(const id of Object.keys(E.CURVES))for(const place of ['left','right']){
  const fig=E.integralFigure(id,2,9,place);assert.equal(fig.bars.length,8);
  assert.equal(fig.shows,(place==='left')===E.CURVES[id].increasing?'lower':'upper');
  assert.deepEqual(fig.interval,place==='left'?[1,9]:[2,10]);
  for(const b of fig.bars)assert.ok(Number.isFinite(b.x)&&Number.isFinite(b.y)&&b.w>0&&b.h>=0);
  assert.match(fig.curve,/^M[\d. L-]+$/);
 }
 assert.throws(()=>E.integralFigure('square',1,4,'middle'),RangeError);
});

test('ratio bound: hand-checked default, the bound holds and the first valid start is minimal',()=>{
 const r=E.ratioTail(2,'2/5',3);
 assert.equal(r.r.toString(),'32/45');assert.equal(r.head.toString(),'26/25');assert.equal(r.exact.toString(),'70/27');
 assert.equal(r.tailBound.toString(),'648/325');assert.equal(r.firstStart,2);
 const s=E.ratioTail(1,'3/4',4);assert.equal(s.r.toString(),'15/16');assert.equal(s.exact.toString(),'12');assert.equal(s.tailBound.toString(),'81/4');
 for(let p=0;p<=3;p++)for(const x of E.RATIO_CHOICES)for(let k0=1;k0<=20;k0++){
  const t=E.ratioTail(p,x,k0),v=Number(fr(x)[0])/Number(fr(x)[1]),a=k=>k**p*v**k;
  // a_{k+1}/a_k = ((k+1)/k)^p·x < 1 exactly when (k+1)^p·num < k^p·den, compared in integers
  const below=k=>BigInt(k+1)**BigInt(p)*fr(x)[0]<BigInt(k)**BigInt(p)*fr(x)[1];
  assert.equal(t.ok,below(k0),`${p} ${x} ${k0}`);
  if(t.ok){let tail=0;for(let k=k0;k<8000;k++)tail+=a(k);assert.ok(tail<=t.tailBound.toNumber()*(1+1e-12),`${p} ${x} ${k0}`);}
  let first=1;while(!below(first))first++;assert.equal(t.firstStart,first);
 }
 assert.throws(()=>E.ratioTail(2,'1',3),RangeError);assert.throws(()=>E.ratioTail(5,'1/2',3),RangeError);assert.throws(()=>E.ratioTail(1,'1/2',0),RangeError);
 assert.ok(E.tailFigure(r).bars.length>=24);
});

test('splitting: lower bound (n − s)·f(s+1), upper n·f(n), best split by brute force',()=>{
 const r=E.splitBound('linear',20,10);assert.equal(r.sum,210);assert.equal(r.lower,110);assert.equal(r.upper,400);
 const fs={linear:k=>k,square:k=>k*k,cube:k=>k**3,sqrt:Math.sqrt,lg:Math.log2};
 for(const [id,f] of Object.entries(fs))for(const n of [2,3,10,24,60]){
  let sum=0;for(let k=1;k<=n;k++)sum+=f(k);
  let bestS=0,best=-1;for(let s=0;s<n;s++){let kept=0,min=Infinity;for(let k=s+1;k<=n;k++){kept++;min=Math.min(min,f(k));}if(kept*min>best+1e-12){best=kept*min;bestS=s;}}
  for(const s of [0,Math.floor(n/2),n-1]){const t=E.splitBound(id,n,s);assert.ok(Math.abs(t.sum-sum)<1e-9*sum);assert.ok(t.lower<=sum+1e-9&&sum<=t.upper+1e-9);}
  const t=E.splitBound(id,n,0);assert.equal(t.best.s,bestS,`${id} n=${n}`);assert.ok(Math.abs(t.best.lower-best)<1e-9*Math.max(1,best));
 }
 assert.throws(()=>E.splitBound('linear',20,20),RangeError);assert.throws(()=>E.splitBound('linear',1,0),RangeError);
 assert.equal(E.splitFigure(r).bars.filter(b=>b.kept).length,10);
});

test('practice: deterministic, every answer re-derived independently, grading exact and by rounding',()=>{
 const num=s=>s.replace(/−/g,'-');
 for(const kind of Object.keys(E.PRACTICE_KINDS))for(let i=0;i<40;i++){
  const p=E.makeProblem(kind,i),again=E.makeProblem(kind,i);assert.equal(p.prompt,again.prompt);assert.ok(p.answer.eq(again.answer));
  if(kind!=='mixed')assert.equal(p.kind,kind);
  assert.ok(p.steps.length>=2&&p.steps.every(s=>s.length>10));assert.doesNotMatch(p.prompt+p.steps.join(''),/undefined|NaN|\[object/);
  const P=num(p.prompt);let m,want;
  if((m=P.match(/^Evaluate Σ_\{k=(\d+)\}\^\{(\d+)\} \((\d+)k ([+-]) (\d+)\)\.$/))){const d=(m[4]==='-'?-1:1)*+m[5];want=brute(+m[1],+m[2],k=>[BigInt(+m[3]*k+d),1n]);}
  else if((m=P.match(/^Evaluate Σ_\{k=(\d+)\}\^\{(\d+)\} k²\.$/)))want=brute(+m[1],+m[2],k=>[BigInt(k*k),1n]);
  else if((m=P.match(/^Evaluate Σ_\{k=0\}\^\{(\d+)\} (\d+)·\(?([-\d/]+)\)?\^k\.$/)))want=brute(0,+m[1],k=>fmul([BigInt(m[2]),1n],fpow(fr(m[3]),k)));
  else if((m=P.match(/^Evaluate Σ_\{k=(\d+)\}\^\{∞\} (\d+)·\(([\d/]+)\)\^k\.$/))){const x=fr(m[3]);want=fmul(fmul([BigInt(m[2]),1n],fpow(x,+m[1])),norm([x[1],x[1]-x[0]]));}
  else if((m=P.match(/^Evaluate Σ_\{k=1\}\^\{∞\} k·\(([\d/]+)\)\^k\.$/))){const x=fr(m[1]);want=norm([x[0]*x[1],(x[1]-x[0])**2n]);}
  else if((m=P.match(/^Evaluate Σ_\{k=(\d+)\}\^\{(\d+)\} 1\/\(k\(k\+1\)\)\.$/)))want=brute(+m[1],+m[2],k=>[1n,BigInt(k*(k+1))]);
  else if((m=P.match(/^Evaluate Σ_\{k=(\d+)\}\^\{(\d+)\} 2\/\(k\(k\+2\)\)\.$/)))want=brute(+m[1],+m[2],k=>[2n,BigInt(k*(k+2))]);
  else if((m=P.match(/(lower|upper) bound for Σ_\{k=(\d+)\}\^\{(\d+)\} k³/))){const [lo,hi]=m[1]==='lower'?[+m[2]-1,+m[3]]:[+m[2],+m[3]+1];want=norm([BigInt(hi**4-lo**4),4n]);
   const exact=brute(+m[2],+m[3],k=>[BigInt(k**3),1n]);const c=(x,y)=>x[0]*y[1]-y[0]*x[1];assert.ok(m[1]==='lower'?c(want,exact)<=0n:c(want,exact)>=0n);}
  else if((m=P.match(/(lower|upper) bound for Σ_\{k=(\d+)\}\^\{(\d+)\} 1\/k²/))){const [lo,hi]=m[1]==='lower'?[+m[2],+m[3]+1]:[+m[2]-1,+m[3]];want=norm([BigInt(hi-lo),BigInt(lo*hi)]);}
  else assert.fail('unrecognised prompt: '+p.prompt);
  same(p.answer,want,p.prompt);
  assert.equal(E.checkAnswer(p,p.answer.toString()).status,'correct');
  assert.equal(E.checkAnswer(p,p.answer.add(1).toString()).status,'incorrect');
 }
 const third={answer:E.q(1,3)};
 assert.equal(E.checkAnswer(third,'0.3333').status,'correct');assert.equal(E.checkAnswer(third,'0.333').status,'incorrect');
 assert.equal(E.checkAnswer(third,'0.3334').status,'incorrect');assert.equal(E.checkAnswer(third,'2/6').status,'correct');
 assert.equal(E.checkAnswer(third,'one third').status,'invalid');
 assert.equal(E.makeProblem('mixed',0).prompt,E.makeProblem('mixed',0).prompt);assert.throws(()=>E.makeProblem('other',0),RangeError);
});

test('page: ids once, labelled controls, defaults match the engine, sources and refreshers linked, neutral wording',()=>{
 const html=readFileSync(new URL('../site/visualizations/summations.html',import.meta.url),'utf8');
 const body=html.replace(/<script[\s\S]*?<\/script>/g,'');
 assert.match(html,/<main id="main" class="lab" data-basis="syllabus-open-sources">/);
 const ids=[...body.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 for(const m of body.matchAll(/<(input|select)\b[^>]*\bid="([^"]+)"/g))assert.match(body,new RegExp(`<label for="${m[2]}"`),m[2]+' has a label');
 for(const id of ['split-svg','tail-svg','int-svg'])assert.match(body,new RegExp(`<svg id="${id}"[^>]*role="img"[^>]*>\\s*<title`),id);
 for(const id of ['split-status','tail-status','int-status','practice-feedback'])assert.match(body,new RegExp(`id="${id}" role="status"`),id);
 for(const id of ['split-reset','tail-reset','int-reset','practice-reset']){const at=body.indexOf(`id="${id}"`);assert.ok(at>0,id);
  const before=body.slice(0,at);assert.ok(before.lastIndexOf('<div class="actions">')>before.lastIndexOf('<div class="controls">'),id+' sits in an actions row, not in the controls grid');}
 // Defaults in the markup are the ones the controller resets to, and give a valid engine state.
 const val=id=>body.match(new RegExp(`id="${id}"[^>]*value="([^"]+)"`))[1],sel=id=>body.match(new RegExp(`<select id="${id}">[\\s\\S]*?<option value="([^"]+)" selected`))[1];
 assert.match(html,new RegExp(`SPLIT_DEFAULT=\\{f:'${sel('split-f')}',n:${val('split-n')},s:${val('split-s')}\\}`));
 assert.match(html,new RegExp(`TAIL_DEFAULT=\\{p:'${sel('tail-p')}',x:'${sel('tail-x')}',k0:${val('tail-k0')}\\}`));
 assert.match(html,new RegExp(`INT_DEFAULT=\\{f:'${sel('int-f')}',m:${val('int-m')},n:${val('int-n')},place:'${sel('int-place')}'\\}`));
 assert.ok(E.splitBound(sel('split-f'),+val('split-n'),+val('split-s')).lower>0);assert.ok(E.ratioTail(+sel('tail-p'),sel('tail-x'),+val('tail-k0')).ok);
 assert.ok(E.integralBounds(sel('int-f'),+val('int-m'),+val('int-n')).holds);
 assert.match(body,/CLRS App\. A/);
 assert.match(body,/href="https:\/\/ocw\.mit\.edu\/courses\/6-042j-mathematics-for-computer-science-spring-2015\/"/);
 for(const id of ['series-and-sums','summation-bounds','arithmetic-geometric-sequences','series-convergence-tests'])assert.match(body,new RegExp(`href="https://rhhanson-umd\\.github\\.io/math/${id}/"`),id);
 assert.match(body,/href="\.\/foundations\.html#growth"/);assert.match(body,/href="\.\/foundations\.html#randomized-quick"/);
 const visible=body.replace(/<style[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ');
 assert.doesNotMatch(visible,/\b(?:the course|the instructor|in class|lectures?|slides?|homework|HW|exams?|recitations?|transcripts?)\b/i);
});
