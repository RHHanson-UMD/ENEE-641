import test from 'node:test';
import assert from 'node:assert/strict';
import {graphs,bfs,topologicalPeel,validTopologicalOrder} from '../site/visualizations/graph-traversal-engine.js';
test('BFS: independently derived hop distances and unreachable vertex',()=>{
 const g=graphs.bfs,r=bfs(g.n,g.edges,0);
 assert.deepEqual(r.dist,[0,1,1,2,2,3,Infinity]);
 assert.deepEqual(r.order,[0,1,2,3,4,5]);
 assert.equal(r.states[0].queue[0],0);
});
test('BFS: source changes distances and initial state',()=>{
 const g=graphs.bfs,r=bfs(g.n,g.edges,5);
 assert.equal(r.dist[5],0);assert.equal(r.dist[0],3);
 assert.equal(r.dist[6],Infinity);
});
test('topological DAG: every precedence relation is respected',()=>{
 const g=graphs.topo,r=topologicalPeel(g.n,g.edges);
 assert.equal(r.hasCycle,false);assert.deepEqual(r.order,[0,1,2,3,4,5]);
 assert.ok(validTopologicalOrder(g.n,g.edges,r.order));
});
test('topological sort detects a directed cycle',()=>{
 const edges=[[0,1],[1,2],[2,0]],r=topologicalPeel(3,edges);
 assert.equal(r.hasCycle,true);assert.equal(r.order.length,0);
 assert.equal(validTopologicalOrder(3,edges,r.order),false);
});
test('zero edge graph: all vertices are valid topological order',()=>{
 const r=topologicalPeel(3,[]);
 assert.equal(r.hasCycle,false);assert.deepEqual(r.order,[0,1,2]);
});
test('invalid edges and BFS source rejected',()=>{
 assert.throws(()=>bfs(2,[[0,2]],0));
 assert.throws(()=>topologicalPeel(2,[[0,0]]));
 assert.throws(()=>bfs(2,[],2));
});

test('PRINT-PATH: following parents from each reachable vertex gives a real path of d(v) edges',()=>{
 const g=graphs.bfs,r=bfs(g.n,g.edges,0),edge=new Set(g.edges.flatMap(([u,v])=>[u+':'+v,v+':'+u]));
 for(let v=0;v<g.n;v++){
  if(r.dist[v]===Infinity){assert.equal(r.parent[v],null);continue;}
  const path=[v];while(r.parent[path.at(-1)]!==null)path.push(r.parent[path.at(-1)]);
  assert.equal(path.at(-1),0);assert.equal(path.length-1,r.dist[v]);
  for(let i=1;i<path.length;i++)assert.ok(edge.has(path[i-1]+':'+path[i]));
 }
});
test('parents depend on adjacency order, distances do not',()=>{
 const g=graphs.bfs,swap=v=>v===1?2:v===2?1:v,r=bfs(g.n,g.edges,0),s=bfs(g.n,g.edges.map(e=>e.map(swap)),0);
 for(let v=0;v<g.n;v++)assert.equal(s.dist[swap(v)],r.dist[v]);
 assert.equal(r.parent[3],1);assert.equal(swap(s.parent[swap(3)]),2,'the other distance-1 neighbour becomes the parent');
});
test('the page states its notation and orders representations, BFS and topological order',async()=>{
 const {readFileSync}=await import('node:fs');
 const html=readFileSync(new URL('../site/visualizations/graph-traversal.html',import.meta.url),'utf8'),text=html.replace(/<script[\s\S]*?<\/script>/g,'');
 assert.match(text,/<p class="notation" id="notation"><strong>Notation\.<\/strong>[^<]*d\(v\)/);
 assert.equal((text.match(/\bv\.d\b/g)||[]).length,1,'the CLRS dot form is mentioned once');
 const order=['id="representations"','id="proof"','id="bfs-pseudocode"','id="bfs-correctness"','id="bfs-time"','id="print-path"','id="topological"'].map(x=>text.indexOf(x));
 assert.ok(order.every(i=>i>0));assert.deepEqual([...order].sort((a,b)=>a-b),order);
 assert.ok(text.indexOf('<strong>Peeling.</strong>')<text.indexOf('The DFS method comes second'));
 assert.match(text,/href="\.\/graph-structure\.html#dfs-topological"/);
});
