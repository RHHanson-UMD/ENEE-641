import test from 'node:test';import assert from 'node:assert/strict';
import{widgetEdges,widgetPath,WIDGET_PRACTICE,widgetRequirement,isVertexCover,SOURCE_COVER,PRACTICE_COVERS,buildCoverToHamiltonian,coverWitness,verifyHamiltonian,SOURCE_TSP,PRACTICE_TSP,tourCost,tspOptimum}from '../site/visualizations/hamiltonian-figures-engine.js';
const key=(a,b)=>[a,b].sort().join(':');
test('Figure 34.16 precise 12-node gadget, four cross edges and allowed traversals',()=>{
 const edges=widgetEdges(),set=new Set(edges.map(([a,b])=>key(a,b)));
 assert.equal(edges.length,14);assert.equal(set.size,14);
 for(const side of ['L','R']){const full=widgetPath('e0',side,true),half=widgetPath('e0',side,false);
 assert.equal(full.length,12);assert.equal(new Set(full).size,12);assert.equal(half.length,6);
 for(const path of [full,half])for(let i=1;i<path.length;i++)assert.ok(set.has(key(path[i-1],path[i])),'Invalid gadget traversal '+path[i-1]+' -> '+path[i]);}
});
test('Figure 34.17 source has four original edges, k=2, cover {w,y} and a 50-vertex cycle',()=>{
 assert.deepEqual(SOURCE_COVER.edges,[['w','x'],['x','y'],['w','y'],['w','z']]);
 assert.equal(isVertexCover(SOURCE_COVER.vertices,SOURCE_COVER.edges,['w','y']),true);
 const graph=buildCoverToHamiltonian(SOURCE_COVER),result=coverWitness(SOURCE_COVER,['w','y']);
 assert.equal(graph.vertexList.length,50);assert.equal(result.valid,true);
 assert.equal(result.cycle.length,51);assert.equal(result.cycle[0],result.cycle.at(-1));
 assert.equal(verifyHamiltonian(graph,result.cycle),true);
 assert.equal(coverWitness(SOURCE_COVER,['x','z']).valid,false);
});
test('all source k-subsets satisfy witness iff cover; two original practice graphs',()=>{
 const instances=[SOURCE_COVER,...PRACTICE_COVERS];
 for(const ins of instances){const n=ins.vertices.length,k=ins.k;
 for(let mask=0;mask<(1<<n);mask++){let chosen=ins.vertices.filter((_,i)=>mask&(1<<i));if(chosen.length!==k)continue;
 assert.equal(coverWitness(ins,chosen).valid,isVertexCover(ins.vertices,ins.edges,chosen),'Cover equivalence '+ins.name+' '+chosen);}
 assert.equal(coverWitness(ins,ins.cover).valid,true);}
});
test('Figure 34.18 exact 4-city weights, source minimum tour and two practice optima',()=>{
 assert.deepEqual(SOURCE_TSP.edges,[['u','v',4],['u','x',3],['x','w',5],['v','w',2],['u','w',1],['v','x',1]]);
 assert.equal(tourCost(SOURCE_TSP,['u','x','v','w']),7);
 assert.equal(tspOptimum(SOURCE_TSP).best.cost,7);
 assert.equal(tspOptimum(PRACTICE_TSP[0]).best.cost,10);
 assert.equal(tspOptimum(PRACTICE_TSP[1]).best.cost,6);
 assert.throws(()=>tourCost(SOURCE_TSP,['u','x','x','w']));
});
test('figure graph model rejects duplicate source edges',()=>{
 assert.throws(()=>buildCoverToHamiltonian({vertices:['a','b'],edges:[['a','b'],['b','a']],k:1}));
});
test('Figure 34.16 oracle: exactly three ways to cover the gadget with paths between its end vertices',()=>{
 const adj=new Map();for(const[a,b]of widgetEdges())for(const[x,y]of[[a,b],[b,a]]){if(!adj.has(x))adj.set(x,[]);adj.get(x).push(y);}
 const ends=['e0:L1','e0:L6','e0:R1','e0:R6'],paths=[];
 const dfs=(p,seen)=>{const last=p.at(-1);if(p.length>1&&ends.includes(last)&&p[0]<last)paths.push(p.slice());for(const n of adj.get(last))if(!seen.has(n)){seen.add(n);p.push(n);dfs(p,seen);p.pop();seen.delete(n);}};
 for(const s of ends)dfs([s],new Set([s]));
 const canon=ps=>ps.map(p=>p[0]<p.at(-1)?p.join(','):p.slice().reverse().join(',')).sort().join(' + ');
 const covers=new Set(paths.filter(p=>p.length===12).map(p=>canon([p])));
 for(let i=0;i<paths.length;i++)for(let j=i+1;j<paths.length;j++){const a=paths[i],b=paths[j];if(a.length+b.length===12&&!a.some(x=>b.includes(x)))covers.add(canon([a,b]));}
 const required=new Set([['a'],['b'],['a','b']].map(sel=>canon(widgetRequirement(['a','b'],sel).paths)));
 assert.equal(covers.size,3);assert.deepEqual([...covers].sort(),[...required].sort());
 assert.deepEqual(widgetRequirement(['a','b'],[]),{kind:'none',paths:[]});
});
test('Figure 34.16 practice scenarios: two original instances and a boundary case agree with the full reduction',()=>{
 assert.deepEqual(WIDGET_PRACTICE.map(x=>widgetRequirement(x.edge,x.cover).kind),['v','both','none']);
 assert.equal(new Set(WIDGET_PRACTICE.map(x=>x.name)).size,WIDGET_PRACTICE.length);
 for(const ex of WIDGET_PRACTICE){
  const g=ex.graph,idx=g.edges.findIndex(([p,q])=>(p===ex.edge[0]&&q===ex.edge[1])||(p===ex.edge[1]&&q===ex.edge[0]));
  assert.ok(idx>=0,ex.name+': edge in graph');
  const req=widgetRequirement(ex.edge,ex.cover,'e'+idx),w=coverWitness(g,ex.cover);
  assert.equal(w.valid,isVertexCover(g.vertices,g.edges,ex.cover)&&ex.cover.length===g.k,ex.name);
  if(!w.valid){assert.equal(req.kind,'none');assert.ok(!isVertexCover(g.vertices,g.edges,ex.cover));continue;}
  const runs=[];let run=[];for(const x of w.cycle){if(x.startsWith('e'+idx+':'))run.push(x);else if(run.length){runs.push(run);run=[];}}
  assert.deepEqual(runs.map(r=>r.join(',')).sort(),req.paths.map(r=>r.join(',')).sort(),ex.name+': cycle passes the gadget as required');
 }
});
