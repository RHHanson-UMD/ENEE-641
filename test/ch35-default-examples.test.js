import test from 'node:test';
import assert from 'node:assert/strict';
import * as defaults from '../site/visualizations/ch35-default-examples.js';
import {vertexCoverDefault as vc,tspDefault as tsp,setCoverDefault as sc,subsetSumDefault as ss,trimDefault as tl} from '../site/visualizations/ch35-default-examples.js';
import {approxVertexCover,optimumCover,isCover} from '../site/visualizations/vertex-cover-engine.js';
import {metricTsp,setCover,trim,exactSubsetSum,approxSubsetSum} from '../site/visualizations/approximation-engine.js';

// Independent oracles, written without the engines.
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const tourCost=(pts,order)=>order.reduce((s,u,i)=>s+dist(pts[u],pts[order[(i+1)%order.length]]),0);
function bruteTour(pts){let best=Infinity;const rest=pts.map((_,i)=>i).slice(1);
 const go=(pre,left)=>{if(!left.length){best=Math.min(best,tourCost(pts,[0,...pre]));return;}left.forEach((x,i)=>go([...pre,x],[...left.slice(0,i),...left.slice(i+1)]));};go([],rest);return best;}
function bruteCover(n,edges){for(let k=0;k<=n;k++)for(let m=0;m<1<<n;m++){const s=[...Array(n).keys()].filter(i=>m>>i&1);if(s.length===k&&edges.every(([u,v])=>s.includes(u)||s.includes(v)))return k;}}
function bruteSetCover(U,S){for(let k=1;k<=S.length;k++)for(let m=0;m<1<<S.length;m++){const p=[...Array(S.length).keys()].filter(i=>m>>i&1);if(p.length===k&&U.every(x=>p.some(i=>S[i].includes(x))))return k;}}
function trimOracle(L,d){const out=[L[0]];for(const y of L.slice(1))if(y>out.at(-1)*(1+d))out.push(y);return out;}
function bruteSubset(V,t){let best=0;for(let m=0;m<1<<V.length;m++){const s=V.reduce((a,v,i)=>m>>i&1?a+v:a,0);if(s<=t&&s>best)best=s;}return best;}

test('every Chapter 35 default is an original example labelled with the figure it is in the style of',()=>{
  const all=Object.values(defaults).filter(x=>x&&typeof x==='object');
  assert.equal(all.length,5);
  for(const d of all){assert.match(d.provenance,/^Original example in the style of CLRS 2nd ed\., /,d.id);assert.match(d.id,/^original-/);assert.ok(!('figure' in d),d.id+': no exact-figure claim');}
});

test('vertex cover default: the matching doubles the optimum (6 against 3)',()=>{
  const result=approxVertexCover(vc.n,vc.edges);
  assert.equal(vc.edges.length,8);
  assert.deepEqual(result.matching.map(i=>vc.edges[i]),vc.expectedMatching);
  assert.equal(result.cover.length,vc.expectedCoverSize);assert.ok(isCover(vc.n,vc.edges,result.cover));
  assert.equal(optimumCover(vc.n,vc.edges).length,vc.expectedOptimumSize);
  assert.equal(bruteCover(vc.n,vc.edges),vc.expectedOptimumSize);
  assert.equal(vc.positions.length,vc.n);
});

test('metric TSP default: preorder tour within twice the optimum, checked by brute force',()=>{
  assert.equal(tsp.points.length,8);
  assert.ok(tsp.points.every(([x,y])=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<=5&&y>=0&&y<=4));
  assert.equal(new Set(tsp.points.map(String)).size,8);
  const r=metricTsp(tsp.points),opt=bruteTour(tsp.points);
  assert.equal(r.preorder[0],0);assert.deepEqual([...r.preorder].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7]);
  assert.ok(Math.abs(r.approxCost-tourCost(tsp.points,r.preorder))<1e-9);
  assert.ok(Math.abs(r.optimum-opt)<1e-9);
  assert.ok(r.mstCost<=opt+1e-9);assert.ok(r.approxCost>opt+0.5,'shows a visible gap');assert.ok(r.approxCost<=2*opt);
});

test('set cover default: greedy takes 4 sets where 3 suffice, with no ties',()=>{
  const r=setCover(sc.universe,sc.sets,sc.preferredOrder);
  assert.equal(r.selected.length,4);assert.equal(r.optimal.length,3);assert.equal(bruteSetCover(sc.universe,sc.sets),3);
  assert.equal(r.ratio,4/3);
  // Each greedy step's choice strictly beats every other set, so the tie-break order does not matter.
  let covered=new Set();
  for(const step of r.steps){const gains=sc.sets.map(s=>s.filter(x=>!covered.has(x)).length),best=Math.max(...gains);
    assert.equal(gains.filter(g=>g===best).length,1);assert.equal(gains[step.index],best);sc.sets[step.index].forEach(x=>covered.add(x));}
  assert.equal(covered.size,12);
});

test('TRIM and SUBSET-SUM defaults: oracle lists and a visible (1+ε) gap',()=>{
  assert.deepEqual(trim(tl.values,tl.delta),trimOracle(tl.values,tl.delta));
  assert.ok(trim(tl.values,tl.delta).length<tl.values.length);
  const exact=exactSubsetSum(ss.values,ss.target),r=approxSubsetSum(ss.values,ss.target,ss.epsilon);
  assert.equal(exact,bruteSubset(ss.values,ss.target));
  assert.ok(r.best<exact,'the scheme returns less than the optimum here');
  assert.ok(r.best<=ss.target);assert.ok(exact<=r.best*(1+ss.epsilon));
  assert.equal(r.delta,ss.epsilon/(2*ss.values.length));
});

test('independent practice alternatives remain valid',()=>{
  for(const edges of [[[0,1],[1,2]],[[0,1],[1,2],[2,0]],[[0,1],[0,2],[0,3]]]){
    const n=Math.max(...edges.flat())+1,out=approxVertexCover(n,edges);
    assert.ok(isCover(n,edges,out.cover));
    assert.ok(out.cover.length<=2*optimumCover(n,edges).length);
  }
  for(const points of [
    [[0,0],[2,0],[2,2],[0,2]],
    [[0,0],[1,2],[4,3],[8,2],[9,4]],
    [[0,0],[1,0],[2,0],[3,0]]
  ]){
    const r=metricTsp(points);assert.ok(r.approxCost<=2*r.optimum+1e-8);
  }
});

test('invalid set-cover tie preference rejected',()=>{
 assert.throws(()=>setCover([1,2],[[1],[2]],[0,0]),/tie-breaking/);
});
