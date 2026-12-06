import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dfsTrace,analyzeDirectedDFS} from '../site/visualizations/graph-structure-engine.js';
import {DFS_EXAMPLES} from '../site/visualizations/dfs-examples.js';

// Independent oracle: reachability through vertices still white when u is discovered (the white-path theorem),
// and edge classes read off the discovery/finish intervals.
function whiteReach(n,edges,directed,d,u){
 const adj=Array.from({length:n},()=>[]);for(const [a,b] of edges){adj[a].push(b);if(!directed)adj[b].push(a);}
 const out=new Set([u]),q=[u];
 for(let i=0;i<q.length;i++)for(const v of adj[q[i]])if(!out.has(v)&&d[v]>d[u]){out.add(v);q.push(v);}
 return out;
}
function check(n,edges,directed,start){
 const r=dfsTrace(n,edges,{directed,start}),{discover:d,finish:f,parent}=r;
 assert.deepEqual([...d,...f].sort((a,b)=>a-b),Array.from({length:2*n},(_,i)=>i+1),'timestamps are 1..2n');
 assert.equal(d[start],1,'the chosen start is discovered first');
 const desc=(u,v)=>d[u]<d[v]&&f[v]<f[u];
 for(let u=0;u<n;u++){
  assert.ok(d[u]<f[u]);
  for(let v=0;v<n;v++)if(u!==v){
   const disjoint=f[u]<d[v]||f[v]<d[u];assert.ok(disjoint||desc(u,v)||desc(v,u),'parenthesis structure');
  }
  const reach=whiteReach(n,edges,directed,d,u);
  for(let v=0;v<n;v++)assert.equal(v===u||desc(u,v),reach.has(v),'white-path theorem');
 }
 edges.forEach(([a,b],id)=>{
  let u=a,v=b;
  if(!directed&&d[b]<d[a]){u=b;v=a;} // an undirected edge is classified from its earlier-discovered end
  const t=r.edgeTypes[id];
  if(parent[v]===u)assert.equal(t,'tree');
  else if(directed&&desc(u,v))assert.equal(t,'forward');
  else if(desc(v,u)||(!directed&&desc(u,v)))assert.equal(t,'back');
  else assert.equal(t,'cross');
 });
 if(!directed)assert.ok(r.edgeTypes.every(t=>t==='tree'||t==='back'),'undirected DFS has only tree and back edges');
 const counts=r.steps.reduce((m,s)=>(m[s.type]=(m[s.type]||0)+1,m),{});
 assert.equal(counts.discover,n);assert.equal(counts.finish,n);assert.equal(counts.explore||0,directed?edges.length:2*edges.length);
 assert.equal(r.edgeTypes.filter(t=>t==='tree').length,n-r.roots.length,'one tree edge per non-root vertex');
 return r;
}
test('directed DFS: every simple digraph on up to 4 vertices, from every start vertex',()=>{
 for(let n=1;n<=4;n++){
  const arcs=[];for(let u=0;u<n;u++)for(let v=0;v<n;v++)if(u!==v)arcs.push([u,v]);
  for(let mask=0;mask<1<<arcs.length;mask++){const edges=arcs.filter((_,i)=>mask>>i&1);for(let s=0;s<n;s++)check(n,edges,true,s);}
 }
});
test('undirected DFS: every simple graph on up to 5 vertices, from every start vertex',()=>{
 for(let n=1;n<=5;n++){
  const pairs=[];for(let u=0;u<n;u++)for(let v=u+1;v<n;v++)pairs.push([u,v]);
  for(let mask=0;mask<1<<pairs.length;mask++){const edges=pairs.filter((_,i)=>mask>>i&1);for(let s=0;s<n;s++)check(n,edges,false,s);}
 }
});
test('from vertex 0 the stepper agrees with analyzeDirectedDFS',()=>{
 const edges=[[0,1],[1,2],[2,0],[0,2],[3,1],[3,4]],a=dfsTrace(5,edges),b=analyzeDirectedDFS(5,edges);
 assert.deepEqual([a.discover,a.finish,a.edgeTypes],[b.discover,b.finish,b.edgeTypes]);
});
test('the stepper rejects self-loops, parallel edges and bad start vertices',()=>{
 assert.throws(()=>dfsTrace(2,[[0,0]]));assert.throws(()=>dfsTrace(2,[[0,1],[0,1]]));
 assert.throws(()=>dfsTrace(2,[[0,1],[1,0]],{directed:false}));assert.doesNotThrow(()=>dfsTrace(2,[[0,1],[1,0]]));
 assert.throws(()=>dfsTrace(2,[],{start:2}));
});
test('DFS examples: an original default showing all four edge classes, and two practice graphs',()=>{
 const [def,...practice]=DFS_EXAMPLES;
 assert.equal(def.id,'default');assert.match(def.provenance,/^Original example in the style of /);
 assert.ok(practice.length>=2);
 const classes=r=>new Set(r.edgeTypes);
 const r=check(def.n,def.edges,def.directed,def.start);
 assert.deepEqual([...classes(r)].sort(),['back','cross','forward','tree']);
 assert.ok(r.roots.length>=2,'the default needs a restart, so the forest has two trees');
 for(const ex of practice){const p=check(ex.n,ex.edges,ex.directed,ex.start);for(const c of ex.shows)assert.ok(classes(p).has(c),ex.id+' shows '+c);for(const c of ex.lacks??[])assert.ok(!classes(p).has(c),ex.id+' has no '+c);}
});
test('the page wires the stepper and cites an open source',()=>{
 const html=readFileSync(new URL('../site/visualizations/graph-structure.html',import.meta.url),'utf8');
 assert.match(html,/import\{analyzeUndirected,dfsTrace[,\w]*\}from'\.\/graph-structure-engine\.js'/);
 assert.match(html,/from'\.\/dfs-examples\.js'/);
 assert.match(html,/<svg id="dfs-svg"[^>]*role="img"/);
 assert.match(html,/>Reset to default example</);
 assert.match(html,/href="https:\/\/jeffe\.cs\.illinois\.edu\/teaching\/algorithms\/"/);
 assert.match(html,/href="\.\/graph-traversal\.html"/);
 assert.match(readFileSync(new URL('../site/visualizations/graph-traversal.html',import.meta.url),'utf8'),/href="\.\/graph-structure\.html"/);
});
