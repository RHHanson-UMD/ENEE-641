import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../site/reviews/review-engine.js';
const {ITEMS,TOPICS,PLACEHOLDER,MASTERY}=E;
const item=id=>ITEMS.find(x=>x.id===id);

// ---- independent oracles (written without the engine) ----
const sortNum=a=>[...a].sort((x,y)=>x-y);
const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(p=>[x,...p]));
function subsets(n){const out=[];for(let m=0;m<1<<n;m++)out.push([...Array(n).keys()].filter(i=>m>>i&1));return out;}
function allPairs(n,edges,directed=true){const d=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?0:Infinity));for(const [a,b,w=1] of edges){d[a][b]=Math.min(d[a][b],w);if(!directed)d[b][a]=Math.min(d[b][a],w);}
 for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(d[i][k]+d[k][j]<d[i][j])d[i][j]=d[i][k]+d[k][j];return d;}
function brutePaths(n,edges,s){const best=Array(n).fill(Infinity);const go=(u,seen,c)=>{best[u]=Math.min(best[u],c);for(const [a,b,w] of edges)if(a===u&&!seen.has(b)){seen.add(b);go(b,seen,c+w);seen.delete(b);}};go(s,new Set([s]),0);return best;}

test('every item is complete: id, topic, citation, open source, and an answer or reference body',()=>{
 assert.equal(new Set(ITEMS.map(x=>x.id)).size,ITEMS.length);
 const topics=new Set(TOPICS.map(t=>t.id));
 for(const x of ITEMS){
  assert.ok(topics.has(x.topic),x.id);assert.match(x.chapter,/CLRS|Parallel|GPUs|2–3|Logic/,x.id);
  assert.ok(!('lecture' in x),x.id+' carries no lecture field');
  const src=x.source;assert.ok(src&&/^https:\/\//.test(src.url)&&src.license,x.id+' open source');
  if(x.type==='R')assert.ok(x.title&&x.body.length>40,x.id);else assert.ok(x.prompt&&x.answer!==undefined&&x.explain,x.id);
 }
 for(const t of TOPICS)assert.ok(ITEMS.some(x=>x.topic===t.id),t.id+' has items');
 assert.equal(PLACEHOLDER.topic,'parallel');
});

test('logic: classifications, CNF, negation and quantifier order recomputed directly',()=>{
 const rows=f=>{let n=0;for(let m=0;m<8;m++){const p=!(m&4),q=!(m&2),r=!(m&1);if(f(p,q,r))n++;}return n;};
 const imp=(a,b)=>!a||b,kind=n=>n===8?'tautology':n===0?'contradiction':'contingent';
 const fa=(p,q,r)=>imp(p,q)&&imp(q,!r)&&p&&r,fb=(p,q,r)=>p===q||q===r||p===r,fc=(p,q,r)=>imp(imp(p,q),imp(!q,r));
 const k1=item('K1').answer;
 for(const [k,f] of [['a',fa],['b',fb],['c',fc]])assert.deepEqual(k1[k],{kind:kind(rows(f)),trueRows:rows(f)},k);
 assert.deepEqual([k1.a.trueRows,k1.b.trueRows,k1.c.trueRows],[0,8,7]);
 const k2=item('K2').answer;assert.equal(k2.cnf,'(p ∨ q ∨ r) ∧ (¬p ∨ ¬q ∨ r)');assert.equal(k2.clauses,2);
 const cnf=(p,q,r)=>(p||q||r)&&(!p||!q||r);assert.equal(rows((p,q,r)=>cnf(p,q,r)===imp(p===q,r)),8,'CNF is equivalent to (p ↔ q) → r');
 assert.equal(item('K3').answer,'∀c>0 ∀n₀≥1 ∃n≥n₀ (f(n) < 0 ∨ f(n) > c·g(n))');
 const k4=item('K4').answer,D=[0,1,2,3],P=(x,y)=>(x+y)%4===3;
 assert.equal(k4.forallExists,D.every(x=>D.some(y=>P(x,y))));assert.equal(k4.existsForall,D.some(y=>D.every(x=>P(x,y))));
 assert.deepEqual(k4.witnesses,D.map(x=>3-x));
});

test('relations: properties, classes, functions and incomparable pairs recomputed from the definitions',()=>{
 const A=[1,2,3,4,5,6],all=P=>A.flatMap(a=>A.filter(b=>P(a,b)).map(b=>[a,b]));
 const check=P=>({reflexive:A.every(a=>P(a,a)),symmetric:A.every(a=>A.every(b=>!P(a,b)||P(b,a))),transitive:A.every(a=>A.every(b=>A.every(c=>!(P(a,b)&&P(b,c))||P(a,c))))});
 const even=(a,b)=>(a+b)%2===0,two=(a,b)=>a-b===2||b-a===2;
 assert.deepEqual(item('E1').answer,{...check(even),classes:[A.filter(x=>x%2===1),A.filter(x=>x%2===0)]});
 assert.deepEqual(check(even),{reflexive:true,symmetric:true,transitive:true});
 const e2=item('E2').answer;assert.deepEqual({reflexive:e2.reflexive,symmetric:e2.symmetric,transitive:e2.transitive},check(two));
 assert.deepEqual(check(two),{reflexive:false,symmetric:true,transitive:false});
 assert.ok(two(1,3)&&two(3,1)&&!two(1,1));assert.equal(e2.counterexample,'(1, 3) and (3, 1) are in R but (1, 1) is not');
 assert.equal(all(two).length,8);
 const fn=(D,C,f)=>{const v=D.map(f);return {injective:new Set(v).size===D.length,surjective:C.every(c=>v.includes(c))};};
 assert.deepEqual(item('E3').answer,{f:fn([0,1,2,3,4,5,6,7],[0,1,2,3],x=>x>>1),g:fn([0,1,2,3],[0,1,2,3,4,5,6,7],x=>2*x+1)});
 assert.deepEqual(item('E3').answer,{f:{injective:false,surjective:true},g:{injective:true,surjective:false}});
 const D=[1,2,3,6,9,18],div=(a,b)=>b%a===0,inc=[];
 for(const a of D)for(const b of D)if(a<b&&!div(a,b)&&!div(b,a))inc.push(`{${a}, ${b}}`);
 const antisym=D.every(a=>D.every(b=>!(div(a,b)&&div(b,a))||a===b)),refl=D.every(a=>div(a,a)),trans=D.every(a=>D.every(b=>D.every(c=>!(div(a,b)&&div(b,c))||div(a,c))));
 assert.deepEqual(item('E4').answer,{partialOrder:refl&&antisym&&trans,incomparable:inc});
 assert.deepEqual(inc,['{2, 3}','{2, 9}','{6, 9}']);
});

test('foundations: insertion-sort state, growth order and recurrences checked numerically',()=>{
 const f1=item('F1').answer;assert.deepEqual(f1.sortedPrefix,sortNum([31,8,22,15]));assert.deepEqual(f1.array.slice(4),[4]);
 // F2: ratios of consecutive functions must tend to 0, checked at two large n through logarithms
 const lg={'(lg n)^5':n=>5*Math.log2(Math.log2(n)),'n lg n':n=>Math.log2(n)+Math.log2(Math.log2(n)),'n^1.5':n=>1.5*Math.log2(n),'n^2 / lg n':n=>2*Math.log2(n)-Math.log2(Math.log2(n)),'2^((lg n)^2)':n=>Math.log2(n)**2};
 const o=item('F2').answer;for(let i=1;i<o.length;i++){const gap=n=>lg[o[i]](n)-lg[o[i-1]](n);assert.ok(gap(2**200)>gap(2**100)&&gap(2**100)>0,o[i-1]+' < '+o[i]);}
 const ratio=(T,g,ns)=>ns.map(n=>E.evalRecurrence(T,n)/g(n));
 const steady=r=>Math.abs(r.at(-1)/r.at(-2)-1)<0.05;
 assert.ok(steady(ratio((n,t)=>3*t(n/2)+n,n=>n**Math.log2(3),[2**18,2**20])));assert.match(item('F3').answer.a.bound,/log_2 3/);
 assert.ok(steady(ratio((n,t)=>9*t(n/3)+n*n,n=>n*n*Math.log2(n),[3**11,3**12])));assert.equal(item('F3').answer.b.bound,'Θ(n^2 lg n)');
 assert.ok(steady(ratio((n,t)=>3*t(n/4)+n*n,n=>n*n,[4**9,4**10])));assert.equal(item('F3').answer.c.bound,'Θ(n^2)');
 assert.ok(steady(ratio((n,t)=>t(n/2)+t(n/4)+n,n=>n,[2**20,2**22])));assert.equal(item('F4').answer.bound,'Θ(n)');
 assert.ok(steady(ratio((n,t)=>3*t(n/3)+n*Math.log2(n),n=>n*Math.log2(n)**2,[3**13,3**14]).map(x=>x)));assert.equal(item('F5').answer.bound,'Θ(n lg^2 n)');
});

test('sorting, heaps and selection against direct checks',()=>{
 const heapOk=a=>a.every((v,i)=>!i||a[(i-1)>>1]>=v);
 assert.equal(item('S1').answer,heapOk([42,30,37,12,28,35,9]));
 const s2=item('S2').answer.heap;assert.ok(heapOk(s2));assert.deepEqual(sortNum(s2),sortNum([11,26,8,30,19,4,21,15]));
 // Independent BUILD-MAX-HEAP written recursively (MAX-HEAPIFY)
 const heapify=(a,i)=>{const l=2*i+1,r=l+1;let m=i;if(l<a.length&&a[l]>a[m])m=l;if(r<a.length&&a[r]>a[m])m=r;if(m!==i){[a[i],a[m]]=[a[m],a[i]];heapify(a,m);}};
 const b=[11,26,8,30,19,4,21,15];for(let i=(b.length>>1)-1;i>=0;i--)heapify(b,i);assert.deepEqual(s2,b);
 const s3=item('S3').answer;assert.deepEqual(s3.extracted,sortNum(b).reverse().slice(0,2));assert.ok(heapOk(s3.heap));assert.deepEqual(sortNum(s3.heap),sortNum(b).slice(0,6));
 const s4=item('S4').answer,inp=[14,3,27,9,20,6,17];assert.equal(s4.index,inp.slice(0,-1).filter(x=>x<=17).length);assert.ok(s4.array.slice(0,s4.index).every(x=>x<=17)&&s4.array.slice(s4.index+1).every(x=>x>17));
 // Independent Lomuto PARTITION (CLRS indices p..r, zero-based here): the pivot's final index, the count of other keys <= pivot,
 // and the one-based position named in the answer and the explanation.
 {const a=[14,3,27,9,20,6,17],r=a.length-1,x=a[r];let i=-1;for(let j=0;j<r;j++)if(a[j]<=x){i+=1;const t=a[i];a[i]=a[j];a[j]=t;}const t=a[i+1];a[i+1]=a[r];a[r]=t;const q=i+1;
  const count=[14,3,27,9,20,6].filter(k=>k<=x).length,ord=['first','second','third','fourth','fifth','sixth','seventh'][q];
  assert.equal(x,17);assert.equal(q,4);assert.equal(count,4);assert.equal(a[q],17);
  const it=item('S4');assert.equal(it.answer.index,q);assert.equal(it.answer.pivot,x);assert.deepEqual(it.answer.array,a);assert.equal(it.answer.position,ord);
  assert.match(it.prompt,/zero-based index/);assert.ok(it.explain.includes('index '+q+' ('+ord+' position)'),it.explain);assert.ok(it.explain.includes('four keys'));}
 const c=[3,1,4,1,0,4,2],s6=item('S6').answer;assert.deepEqual(s6.output,sortNum(c));assert.deepEqual(s6.cumulative,[0,1,2,3,4].map(k=>c.filter(x=>x<=k).length));
 let x=[512,204,733,128,671,340];const passes=[];for(const p of [1,10,100]){x=[...x].sort((a,b)=>Math.floor(a/p)%10-Math.floor(b/p)%10);passes.push(x);}assert.deepEqual(item('S7').answer,passes);
 assert.equal(item('S9').answer.value,sortNum([41,7,29,13,35,2,22])[2]);
});

test('hashing tables recomputed slot by slot',()=>{
 const keys=[23,40,18,7,51,30,62],h1=item('H1').answer;
 for(let s=0;s<11;s++)assert.deepEqual(sortNum(h1.table[s]),sortNum(keys.filter(k=>k%11===s)));
 assert.deepEqual(h1.table[7],keys.filter(k=>k%11===7).reverse(),'new keys go to the head');
 const t=Array(11).fill(null),probes=[];for(const k of keys){for(let i=0;i<11;i++){const s=(k+i)%11;if(t[s]===null){t[s]=k;probes.push(i+1);break;}}}
 assert.deepEqual(item('H2').answer,{table:t,probes});
});

test('search trees: BST delete, successor, red-black and 2–3 results are valid',()=>{
 const b1=item('B1').answer,keys=[50,30,70,20,40,60,80,35];
 assert.equal(b1.successor,sortNum(keys)[sortNum(keys).indexOf(30)+1]);
 // preorder must describe a BST holding the remaining keys
 const rest=keys.filter(k=>k!==30),pre=b1.preorder;assert.deepEqual(sortNum(pre),sortNum(rest));
 const isBstPre=a=>{if(a.length<2)return true;const r=a[0],i=a.findIndex((v,j)=>j>0&&v>r),L=i<0?a.slice(1):a.slice(1,i),R=i<0?[]:a.slice(i);return L.every(v=>v<r)&&R.every(v=>v>r)&&isBstPre(L)&&isBstPre(R);};assert.ok(isBstPre(pre));
 assert.equal(pre[0],50,'the root is unchanged');assert.equal(pre[1],35,'the successor takes 30’s place');
 assert.equal(item('B2').answer,sortNum(keys)[sortNum(keys).indexOf(40)+1]);
 const cases=item('B3').answer.flatMap(x=>x.events).join('|');assert.match(cases,/Case 1/);assert.match(cases,/Case 2/);assert.match(cases,/Case 3/);
 assert.deepEqual(item('B4').answer,['Delete fixup 1: red sibling','Delete fixup 3: near red child','Delete fixup 4: far red child']);
 // B5/B6: leaf-oriented 2–3 trees, read back from the text levels (independent of the engine's node objects).
 const parseLevels=lines=>{
  const leafLine=lines.at(-1),m=/^leaves, depth (\d+): /.exec(leafLine);assert.ok(m,leafLine);
  const groups=[...leafLine.matchAll(/\{([^}]*)\}/g)].map(g=>g[1].split(', ').map(Number));
  const nodes=lines.slice(0,-1).map((l,d)=>{assert.ok(l.startsWith('depth '+d+': '),l);return [...l.matchAll(/\(L (\S+) · M (\S+) · R (\S+)\)/g)].map(x=>x.slice(1).map(y=>y==='–'?null:Number(y)));});
  assert.equal(nodes.length,Number(m[1]),'one line per internal depth');
  // L, M, R of each node at depth d are the maxima of its children at depth d+1, read in order
  const maxima=lvl=>lvl.map(x=>x.length===3?x:[x[0],null,x[1]]);
  assert.deepEqual(nodes.at(-1),maxima(groups),'parents of leaves');
  for(let d=nodes.length-1;d>0;d--){const kids=nodes[d].map(x=>x[2]);let i=0;for(const parent of nodes[d-1]){const c=parent[1]===null?2:3;assert.deepEqual(parent,maxima([kids.slice(i,i+c)])[0]);i+=c;}assert.equal(i,kids.length);}
  assert.ok(groups.every(g=>g.length===2||g.length===3)||nodes.length===0);assert.equal(nodes[0]?.length??1,1,'one root');
  return {height:nodes.length,leaves:groups.flat()};
 };
 const b5=item('B5').answer,s5=parseLevels(b5.tree);
 assert.deepEqual(s5.leaves,[10,20,30,40,50,60,70]);assert.equal(b5.height,2);assert.equal(s5.height,2);
 // height h in edges with 2–3 children per internal node holds between 2^h and 3^h leaves
 assert.ok(2**b5.height<=7&&7<=3**b5.height);
 const ev5=Object.fromEntries(b5.log.map(x=>[x.key,x.events]));
 assert.deepEqual(b5.log.map(x=>x.key),[30,10,50,20,40,60,70]);
 assert.deepEqual(Object.keys(ev5).filter(k=>ev5[k].some(e=>/^Split/.test(e))).map(Number),[20,60],'splits on 20 and 60');
 assert.match(ev5[20].join(' '),/infringement[\s\S]*new root/);assert.match(ev5[40][0],/^absorb\(40, 50\)/);
 const b6=item('B6').answer,s6=parseLevels(b6.tree);
 assert.match(b6.events[0],/^Remove the leaf 50\..*infringement/);
 assert.equal(b6.events.filter(e=>/^Merge/.test(e)).length,2);assert.match(b6.events.at(-1),/^Remove the root/);
 assert.equal(b6.heightBefore,3);assert.equal(b6.heightAfter,2);assert.equal(s6.height,2);
 assert.deepEqual(s6.leaves,[20,65,70,80,85,90,95]);
});

test('augmented trees: order statistics by sorting, interval search by scanning',()=>{
 const k=[15,8,22,4,11,19,27,2,13];assert.equal(item('A1').answer.select4,sortNum(k)[3]);assert.equal(item('A1').answer.rank19,sortNum(k).indexOf(19)+1);
 const ints=[[3,8],[12,18],[20,27],[6,14],[30,33],[15,22],[24,29]],q=[22,23],hits=ints.filter(i=>i[0]<=q[1]&&q[0]<=i[1]);
 const a2=item('A2').answer;assert.ok(hits.some(h=>h[0]===a2.found[0]&&h[1]===a2.found[1]));assert.ok(a2.path.every(p=>!(p[0]<=q[1]&&q[0]<=p[1])));
});

test('dynamic programming against brute force',()=>{
 const prices=[2,5,7,11,13,15],comps=n=>n===0?[[]]:Array.from({length:n},(_,i)=>i+1).flatMap(f=>comps(n-f).map(r=>[f,...r]));
 const best=Math.max(...comps(6).map(c=>c.reduce((s,l)=>s+prices[l-1],0)));const d1=item('D1').answer;
 assert.equal(d1.revenue,best);assert.equal(d1.cuts.reduce((s,l)=>s+prices[l-1],0),best);assert.equal(d1.cuts.reduce((a,b)=>a+b,0),6);
 const p=[6,10,3,12,5],mc=(i,j)=>i===j?0:Math.min(...Array.from({length:j-i},(_,t)=>i+t).map(k=>mc(i,k)+mc(k+1,j)+p[i]*p[k+1]*p[j+1]));
 assert.equal(item('D2').answer.cost,mc(0,3));
 const X='GATTACA',Y='TAGACAT',isSub=(s,t)=>{let i=0;for(const ch of t)if(ch===s[i])i++;return i===s.length;};
 let L=0;for(const sub of subsets(X.length)){const s=sub.map(i=>X[i]).join('');if(isSub(s,Y))L=Math.max(L,s.length);}
 const d3=item('D3').answer;assert.equal(d3.length,L);assert.ok(isSub(d3.sequence,X)&&isSub(d3.sequence,Y));
 const items=[[5,10],[4,40],[6,30],[3,50]];let bv=0;for(const s of subsets(4)){const w=s.reduce((a,i)=>a+items[i][0],0),v=s.reduce((a,i)=>a+items[i][1],0);if(w<=10)bv=Math.max(bv,v);}
 const d4=item('D4').answer;assert.equal(d4.value,bv);assert.equal(d4.chosen.reduce((a,i)=>a+items[i-1][1],0),bv);assert.ok(d4.chosen.reduce((a,i)=>a+items[i-1][0],0)<=10);
});

test('greedy answers are optimal by exhaustive search',()=>{
 const acts=[[2,5],[1,3],[4,7],[3,9],[6,8],[8,12],[7,10],[11,13],[9,14]];let best=0;
 for(const s of subsets(acts.length)){const a=s.map(i=>acts[i]).sort((x,y)=>x[0]-y[0]);if(a.every((x,i)=>!i||a[i-1][1]<=x[0]))best=Math.max(best,a.length);}
 const g1=item('G1').answer;assert.equal(g1.length,best);assert.ok(g1.every((x,i)=>!i||g1[i-1][1]<=x[0]));
 const freq=[12,7,25,4,18,34],mergeCost=fs=>{if(fs.length===1)return 0;let b=Infinity;for(let i=0;i<fs.length;i++)for(let j=i+1;j<fs.length;j++){const rest=fs.filter((_,k)=>k!==i&&k!==j);b=Math.min(b,fs[i]+fs[j]+mergeCost([...rest,fs[i]+fs[j]]));}return b;};
 const g2=item('G2').answer;assert.equal(g2.cost,mergeCost(freq));assert.equal(Object.entries({a:12,b:7,c:25,d:4,e:18,f:34}).reduce((s,[k,f])=>s+f*g2.lengths[k],0),g2.cost);
 assert.ok(Object.values(g2.lengths).reduce((s,l)=>s+2**-l,0)<=1+1e-12,'Kraft inequality');
 // fractional: an optimum has at most one split item, so try every set of whole items plus one partial
 const it=[[10,55],[15,75],[8,40]];let bf=0;for(const s of subsets(3)){const w=s.reduce((a,i)=>a+it[i][0],0);if(w>20)continue;let v=s.reduce((a,i)=>a+it[i][1],0);let extra=0;for(let j=0;j<3;j++)if(!s.includes(j))extra=Math.max(extra,Math.min(it[j][0],20-w)*it[j][1]/it[j][0]);bf=Math.max(bf,v+extra);}
 assert.equal(item('G3').answer.value,bf);
});

test('graphs: BFS by all-pairs distances, DFS/topological/structure items by direct checks',()=>{
 const e=[[0,1],[0,2],[1,3],[2,3],[3,4],[4,5],[2,6],[6,5]];assert.deepEqual(item('R1').answer,allPairs(7,e,false)[0]);
 const r2=item('R2').answer;assert.deepEqual(sortNum([...r2.discover,...r2.finish]),Array.from({length:14},(_,i)=>i+1));
 const dag=[[0,1],[0,2],[1,3],[2,3],[3,4],[2,5],[5,4]],ord=item('R3').answer;assert.ok(dag.every(([u,v])=>ord.indexOf(u)<ord.indexOf(v)));
 const tail=[[0,1],[1,2],[2,0],[2,3],[3,4]],conn=(n,ed,skip)=>{const seen=new Set();const start=[...Array(n).keys()].find(v=>v!==skip);const q=[start];seen.add(start);while(q.length){const u=q.pop();for(const [a,b] of ed)for(const [x,y] of [[a,b],[b,a]])if(x===u&&y!==skip&&!seen.has(y)){seen.add(y);q.push(y);}}return seen.size===n-(skip===undefined?0:1);};
 assert.deepEqual(item('R4').answer.articulation,[0,1,2,3,4].filter(v=>!conn(5,tail,v)));
 assert.deepEqual(item('R4').answer.bridges,tail.filter((_,i)=>!conn(5,tail.filter((__,j)=>j!==i))));
 const kite=[[0,1],[1,2],[2,3],[3,0],[0,2]],deg=[0,1,2,3].map(v=>kite.filter(x=>x.includes(v)).length);
 assert.deepEqual(item('R5').answer,{kind:'trail',endpoints:[0,1,2,3].filter(v=>deg[v]%2)});
});

test('MST and shortest paths against exhaustive oracles',()=>{
 const {vertices:V,edges:Ed}=E.MST_GRAPH;let best=Infinity;
 for(const s of subsets(Ed.length)){if(s.length!==V.length-1)continue;const p=new Map(V.map(v=>[v,v])),f=v=>p.get(v)===v?v:f(p.get(v));let ok=true;for(const i of s){const a=f(Ed[i][0]),b=f(Ed[i][1]);if(a===b){ok=false;break;}p.set(a,b);}if(ok)best=Math.min(best,s.reduce((t,i)=>t+Ed[i][2],0));}
 assert.equal(item('P1').answer.weight,best);assert.equal(item('P2').answer.weight,best);
 // Prim: each joining vertex is reached by a lightest edge leaving the tree so far
 const order=item('P2').answer.order;for(let i=1;i<order.length;i++){const S=new Set(order.slice(0,i));const cross=Ed.filter(([a,b])=>S.has(a)!==S.has(b));const m=Math.min(...cross.map(e=>e[2]));assert.ok(cross.some(e=>e[2]===m&&(e[0]===order[i]||e[1]===order[i])));}
 const toNum=G=>G.edges.map(([a,b,w])=>[G.vertices.indexOf(a),G.vertices.indexOf(b),w]);
 const w1=brutePaths(6,toNum(E.W1_GRAPH),0);assert.deepEqual(E.W1_GRAPH.vertices.map(v=>item('W1').answer.distance[v]),w1);
 const ex=E.W1_GRAPH.vertices.map(v=>item('W1').answer.distance[v]);assert.deepEqual(item('W1').answer.order,[...E.W1_GRAPH.vertices].sort((a,b)=>ex[E.W1_GRAPH.vertices.indexOf(a)]-ex[E.W1_GRAPH.vertices.indexOf(b)]));
 assert.notEqual(E.W2_GRAPH.edges.find(e=>e[2]<0)[0],'s','the negative edge does not leave the source');
 const w2=item('W2').answer;assert.deepEqual(E.W2_GRAPH.vertices.map(v=>w2.distance[v]),brutePaths(5,toNum(E.W2_GRAPH),0));assert.equal(w2.negativeCycle,false);
 assert.ok(w2.passes.length===4&&JSON.stringify(w2.passes[0])!==JSON.stringify(w2.passes.at(-1)),'distances improve over several passes');
 const dag=[[0,1,3],[0,2,2],[1,3,4],[2,3,6],[3,4,1],[2,5,1],[5,4,2]];assert.deepEqual(item('W3').answer,brutePaths(6,dag,0));
 // W4: D(k) = shortest paths whose intermediate vertices lie in {1..k}, by restricted search
 const M=E.W4_MATRIX,edges4=[];M.forEach((r,i)=>r.forEach((w,j)=>{if(i!==j&&w!==Infinity)edges4.push([i,j,w]);}));
 const restricted=(k)=>[0,1,2,3].map(i=>[0,1,2,3].map(j=>{if(i===j)return 0;let b=Infinity;const go=(u,seen,c)=>{for(const [a,v,w] of edges4)if(a===u){if(v===j)b=Math.min(b,c+w);else if(v<k&&!seen.has(v)){seen.add(v);go(v,seen,c+w);seen.delete(v);}}};go(i,new Set([i]),0);return b;}));
 assert.deepEqual(item('W4').answer,[restricted(1),restricted(2)]);
 const {n,edges:e5}=E.W5_GRAPH,w5=item('W5').answer,q=[...e5,...[0,1,2,3].map(v=>[4,v,0])];
 assert.deepEqual(w5.h,brutePaths(5,q,4).slice(0,4));assert.ok(w5.reweighted.every(e=>e[2]>=0));
 const d0=allPairs(n,e5),d1=allPairs(n,w5.reweighted);for(let i=0;i<n;i++)for(let j=0;j<n;j++)assert.equal(d1[i][j],d0[i][j]+w5.h[i]-w5.h[j]);
});

test('NP-completeness and approximation items checked from scratch',()=>{
 const g=E.N1_GRAPH,has=(u,v)=>g.edges.some(([a,b])=>(a===u&&b===v)||(a===v&&b===u));
 assert.equal(item('N1').answer.valid,[0,2,1,3,4].every((u,i,a)=>has(u,a[(i+1)%a.length])));
 assert.equal(item('N2').answer.answer,'A ≤p B');assert.deepEqual(item('N2').choices.filter(c=>c===item('N2').answer.answer).length,1);
 const lits=item('N3').answer.vertices;assert.equal(lits.length,3);assert.deepEqual(lits.map(s=>s.slice(0,2)),['C1','C2','C3']);
 const assign={x1:1,x2:1,x3:0};for(const s of lits){const neg=s.includes('¬'),v=s.match(/x\d/)[0];assert.equal(assign[v],neg?0:1,s+' is true');}
 const fe=[[1,2],[1,4],[1,6],[2,4],[2,6],[4,6],[0,1],[0,2],[0,5],[2,3],[3,4],[5,6]],cover=item('N4').answer.cover.map(l=>'abcdefg'.indexOf(l));
 assert.deepEqual(item('N4').answer.cover,['a','d','f']);
 for(let u=0;u<7;u++)for(let v=u+1;v<7;v++)if(!fe.some(([a,b])=>(a===u&&b===v)||(a===v&&b===u)))assert.ok(cover.includes(u)||cover.includes(v),'complement edge '+u+v+' covered');
 assert.deepEqual(item('N5').answer.clauseCounts.map(c=>c>0),[true,true,true,true]);
 const x1=item('X1').answer;assert.equal(x1.cover,2*x1.optimum);
 const vc=[[0,1],[2,3],[4,5],[1,2],[1,6],[3,4],[5,6],[3,6]];let opt=99;for(const s of subsets(7))if(vc.every(([a,b])=>s.includes(a)||s.includes(b)))opt=Math.min(opt,s.length);assert.equal(x1.optimum,opt);
 const pts=[[0,1],[2,0],[1,3],[3,2],[5,1],[4,4],[2,4],[5,3]],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 let bt=Infinity;for(const p of perms([1,2,3,4,5,6,7])){const t=[0,...p];bt=Math.min(bt,t.reduce((s,u,i)=>s+dist(pts[u],pts[t[(i+1)%8]]),0));}
 assert.equal(item('X2').answer.optimum,+bt.toFixed(2));assert.ok(item('X2').answer.approx<=2*bt);
 const U=[1,2,3,4,5,6,7,8,9,10,11,12],S=[[1,2,5,6,9,10],[1,2,3,4],[5,6,7,8],[9,10,11,12],[3,7],[4,8,12]];let so=99;for(const s of subsets(6))if(U.every(x=>s.some(i=>S[i].includes(x))))so=Math.min(so,s.length);
 assert.equal(item('X3').answer.optimum,so);assert.ok(U.every(x=>item('X3').answer.picked.some(l=>S[+l.slice(1)-1].includes(x))));
 const V=[38,60,75,109,120],T4=293,eps4=0.25;let ex=0;for(const s of subsets(5)){const t=s.reduce((a,i)=>a+V[i],0);if(t<=T4)ex=Math.max(ex,t);}
 assert.equal(item('X4').prompt,'On the approximation lab’s defaults: TRIM 20, 21, 23, 25, 30, 32, 33, 40, 41, 46 with δ = 0.1, and APPROX-SUBSET-SUM on 38, 60, 75, 109, 120 with t = 293 and ε = 0.25.');
 const x4=item('X4').answer;assert.equal(ex,293);assert.equal(x4.exact,ex);assert.equal(x4.approx,282);assert.ok(x4.approx<ex&&ex<=x4.approx*(1+eps4));
 const tr=[x4.trimmed[0]];for(const y of [20,21,23,25,30,32,33,40,41,46].slice(1))if(y>tr.at(-1)*1.1)tr.push(y);assert.deepEqual(x4.trimmed,tr);
});

test('summations items by direct summation and exact fractions',()=>{
 let lin=0;for(let k=5;k<=24;k++)lin+=4*k-3;let sq=0;for(let k=1;k<=12;k++)sq+=k*k;
 assert.deepEqual(item('U1').answer,{linear:lin,squares:sq});
 // Partial sums of (3/7)^k and k(3/7)^k converge to the stated fractions.
 let g=0,d=0;for(let k=0;k<400;k++){g+=(3/7)**k;d+=k*(3/7)**k;}
 const u2=item('U2').answer,val=s=>{const [a,b]=s.split('/').map(Number);return a/(b??1);};
 assert.ok(Math.abs(val(u2.geometric)-g)<1e-12&&Math.abs(val(u2.differentiated)-d)<1e-12);assert.deepEqual(u2,{geometric:'7/4',differentiated:'21/16'});
 let ex=0;for(let k=4;k<=15;k++)ex+=k*k;
 assert.deepEqual(item('U3').answer,{lower:(15**3-3**3)/3,exact:ex,upper:(16**3-4**3)/3});
 const u4=item('U4').answer;let k0=1;while((k0+1)**2*3>=k0**2*5)k0++;
 assert.equal(u4.start,k0);assert.equal(u4.r,'15/16');
 const a=k=>k*k*0.6**k;let tail=0;for(let k=k0;k<3000;k++)tail+=a(k);
 assert.ok(Math.abs(val(u4.exactTail)-tail)<1e-9);assert.ok(Math.abs(val(u4.tailBound)-a(k0)*16)<1e-9);assert.ok(tail<=val(u4.tailBound));
});

test('amortized and parallel items by direct simulation',()=>{
 let bits=0,flips=0;for(let i=0;i<13;i++){const next=bits+1;flips+=(bits^next).toString(2).split('').filter(c=>c==='1').length;bits=next;}assert.equal(item('Z1').answer.flips,flips);assert.ok(flips<=item('Z1').answer.bound);
 const z2=item('Z2').answer;let size=0,num=0,phi=0;for(const r of z2){let c=1;if(num===size){c+=num;size=Math.max(1,2*size);}num++;const np=2*num-size;assert.equal(r.cost,c);assert.equal(r.amortized,c+np-phi);phi=np;}
 assert.ok(z2.slice(1).every(r=>r.amortized===3));
 let st=0,cost=0;for(const op of [5,-3,2,-10,1]){if(op>0){st+=op;cost+=op;}else{const k=Math.min(-op,st);st-=k;cost+=k;}}assert.equal(item('Z3').answer.cost,cost);assert.ok(cost<=item('Z3').answer.bound);
 const l1=item('L1').answer;assert.equal(l1.additions,2*(16-1)+16);assert.equal(l1.depth,2*Math.log2(16)+1);
 assert.deepEqual(item('L2').answer,{lower:Math.max(240/8,12),upper:240/8+12});
 // L6: list 3 → 6 → 1 → 5 → 2 → 4; d(i) is the number of nodes after i.
 const order=[3,6,1,5,2,4],d=[];order.forEach((p,j)=>{d[p-1]=order.length-1-j;});
 assert.deepEqual(item('L6').answer,{afterOne:d.map(x=>Math.min(2,x)),afterTwo:d.map(x=>Math.min(4,x))});
 assert.deepEqual(item('L7').answer,{work:4*64-2,time:2*6+2,bound:(4*64-2)/8+14,doublingWork:64*6+1});
});

test('mastery checklist: unique ids, every topic covered, and lesson links exist',async()=>{
 const {existsSync}=await import('node:fs');
 assert.equal(new Set(MASTERY.map(m=>m.id)).size,MASTERY.length);
 for(const t of TOPICS){assert.ok(MASTERY.some(m=>m.topic===t.id),t.id);assert.ok(existsSync(new URL('../site/'+t.page,import.meta.url)),t.page);}
 for(const m of MASTERY)assert.match(m.text,/^I can [a-z]/);
 for(const x of ITEMS)if(x.page)assert.ok(existsSync(new URL('../site/'+x.page,import.meta.url)),x.id+' '+x.page);
});

test('probability: indicator expectations, counts and Bayes checked by enumeration',()=>{
 // C1: enumerate all 7! permutations; average the fixed points and the left-to-right maxima as exact fractions.
 let fixed=0,maxima=0,count=0;
 for(const p of perms([1,2,3,4,5,6,7])){count++;fixed+=p.filter((v,i)=>v===i+1).length;let best=0;for(const v of p)if(v>best){best=v;maxima++;}}
 const g=(a,b)=>b?g(b,a%b):a,frac=(a,b)=>{const d=g(a,b);return b/d===1?String(a/d):`${a/d}/${b/d}`;};
 assert.deepEqual(item('C1').answer,{fixedPoints:frac(fixed,count),leftToRightMaxima:frac(maxima,count)});
 assert.equal(item('C1').answer.leftToRightMaxima,'363/140');
 // C2: list the selections of 3 from 10 directly.
 let strings=0,permutations=0;const sets=new Set(),multisets=new Set();
 for(let a=0;a<10;a++)for(let b=0;b<10;b++)for(let c=0;c<10;c++){strings++;if(a!==b&&b!==c&&a!==c){permutations++;sets.add([a,b,c].sort().join());}multisets.add([a,b,c].sort().join());}
 assert.deepEqual(item('C2').answer,{strings,permutations,combinations:sets.size,multisets:multisets.size});
 // C4: Bayes over 5000 equally weighted parts (1/50, 19/20 and 1/25 are all multiples of 1/5000).
 const defective=100,flagD=defective*19/20,flagG=(5000-defective)/25;
 assert.equal(item('C4').answer.answer,frac(flagD,flagD+flagG));assert.equal(item('C4').answer.flagged,frac(flagD+flagG,5000));
});

// Exact expected comparison count of randomized quicksort (random pivot, then a
// last-element partition that sends keys <= pivot to the left), by enumerating
// every pivot choice. Written from the definition, without the engine.
const qsExpected=a=>{
 if(a.length<2)return 0;
 let total=0;
 for(let i=0;i<a.length;i++){
  const b=[...a];[b[i],b[b.length-1]]=[b[b.length-1],b[i]];
  const x=b[b.length-1],rest=b.slice(0,-1);
  const left=rest.filter(v=>v<=x),right=rest.filter(v=>v>x);
  total+=rest.length+qsExpected(left)+qsExpected(right);
 }
 return total/a.length;
};
const qsCounts=a=>{ // every possible comparison count over all pivot sequences
 if(a.length<2)return new Set([0]);
 const out=new Set();
 for(let i=0;i<a.length;i++){
  const b=[...a];[b[i],b[b.length-1]]=[b[b.length-1],b[i]];
  const x=b[b.length-1],rest=b.slice(0,-1);
  for(const l of qsCounts(rest.filter(v=>v<=x)))for(const r of qsCounts(rest.filter(v=>v>x)))out.add(rest.length+l+r);
 }
 return out;
};
test('randomized quicksort entry: distinct keys stated, pair probability and the equal-key cost',()=>{
 const e=ITEMS.find(x=>x.title==='Randomized quicksort: expected comparisons');
 assert.ok(e);assert.match(e.body,/^Assume the n keys are distinct/);
 assert.match(e.body,/2\/\(j − i \+ 1\)/);assert.match(e.body,/n\(n − 1\)\/2/);
 // three distinct keys: pairs (1,2), (2,3) and (1,3) give 1 + 1 + 2/3
 assert.ok(Math.abs(qsExpected([3,1,2])-8/3)<1e-12);
 let sum=0;for(let i=1;i<=3;i++)for(let j=i+1;j<=3;j++)sum+=2/(j-i+1);
 assert.ok(Math.abs(sum-8/3)<1e-12);
 // distinct keys agree with the pair formula for larger n
 for(const n of [4,5,6]){let s=0;for(let i=1;i<=n;i++)for(let j=i+1;j<=n;j++)s+=2/(j-i+1);
  assert.ok(Math.abs(qsExpected([...Array(n)].map((_,k)=>(k*7)%n))-s)<1e-9,`n=${n}`);}
 // equal keys: exactly n(n-1)/2 whatever the pivots
 assert.deepEqual([...qsCounts([5,5,5])],[3]);
 for(const n of [2,4,5])assert.deepEqual([...qsCounts(Array(n).fill(1))],[n*(n-1)/2]);
});
