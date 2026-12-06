import test from 'node:test';import assert from 'node:assert/strict';import {analyzeUndirected,analyzeDirectedDFS} from '../site/visualizations/graph-structure-engine.js';
const comps=(n,edges,removedVertex=null,removedEdge=null)=>{const used=Array(n).fill(false);let total=0;for(let u=0;u<n;u++){if(u===removedVertex||used[u])continue;total++;let q=[u];used[u]=true;for(let i=0;i<q.length;i++)for(let id=0;id<edges.length;id++){if(id===removedEdge)continue;const [a,b]=edges[id],v=a===q[i]?b:b===q[i]?a:-1;if(v<0||v===removedVertex||used[v])continue;used[v]=true;q.push(v);}}return total;};
test('triangle with a two-edge tail: correct low-link articulation and bridge oracle',()=>{
 const e=[[0,1],[1,2],[2,0],[2,3],[3,4]],r=analyzeUndirected(5,e);
 assert.deepEqual(r.articulation,[2,3]);assert.deepEqual(r.bridgeIds,[3,4]);assert.equal(r.euler,null);assert.equal(r.biconnectedEdgeComponents.length,3);
});
test('bowtie graph has articulation but no bridges and admits Euler tour',()=>{
 const e=[[0,1],[1,2],[2,0],[2,3],[3,4],[4,2]],r=analyzeUndirected(5,e);
 assert.deepEqual(r.articulation,[2]);assert.deepEqual(r.bridgeIds,[]);assert.equal(r.euler.length,e.length+1);assert.equal(r.euler[0],r.euler.at(-1));assert.equal(r.biconnectedEdgeComponents.length,2);
});
test('simple graph oracle exhaustively verifies articulation and bridges up to 4 vertices',()=>{
 for(let n=1;n<=4;n++){const pairs=[];for(let u=0;u<n;u++)for(let v=u+1;v<n;v++)pairs.push([u,v]);
 for(let mask=0;mask<(1<<pairs.length);mask++){const edges=pairs.filter((_,i)=>mask&(1<<i)),r=analyzeUndirected(n,edges),base=comps(n,edges);
 const expectedArt=[];for(let v=0;v<n;v++)if(comps(n,edges,v)>base)expectedArt.push(v);
 const expectedBr=[];for(let i=0;i<edges.length;i++)if(comps(n,edges,null,i)>base)expectedBr.push(i);
 assert.deepEqual(r.articulation,expectedArt);assert.deepEqual(r.bridgeIds,expectedBr);}}
});
test('Euler tour uses each undirected edge exactly once',()=>{
 const e=[[0,1],[1,2],[2,3],[3,0]],r=analyzeUndirected(4,e);
 const used=[];for(let i=1;i<r.euler.length;i++){let a=r.euler[i-1],b=r.euler[i];let j=e.findIndex(([u,v])=>(u===a&&v===b)||(u===b&&v===a));assert.ok(j>=0);used.push(j);}
 assert.deepEqual(used.slice().sort((a,b)=>a-b),[0,1,2,3]);assert.equal(r.euler.at(-1),r.euler[0]);
});
test('disconnected nonzero-degree graph has no Euler tour',()=>{
 let r=analyzeUndirected(6,[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3]]);
 assert.equal(r.connectedNonisolated,false);assert.equal(r.euler,null);
 assert.throws(()=>analyzeUndirected(3,[[0,1],[1,0]]));});
test('directed DFS classifies back edge on a directed cycle',()=>{
 const a=analyzeDirectedDFS(3,[[0,1],[1,2],[2,0]]);assert.equal(a.hasCycle,true);assert.ok(a.edgeTypes.includes('back'));
 const b=analyzeDirectedDFS(3,[[0,1],[1,2]]);assert.equal(b.hasCycle,false);assert.deepEqual(b.edgeTypes,['tree','tree']);
});

test('bridge test: low(s) = d(s) and low(s) > d(parent) agree on every tree edge of every graph up to 5 vertices',()=>{
 for(let n=2;n<=5;n++){const pairs=[];for(let u=0;u<n;u++)for(let v=u+1;v<n;v++)pairs.push([u,v]);
  for(let mask=0;mask<(1<<pairs.length);mask++){const edges=pairs.filter((_,i)=>mask&(1<<i)),r=analyzeUndirected(n,edges);
   edges.forEach(([a,b],id)=>{const s=r.parent[b]===a?b:r.parent[a]===b?a:-1;if(s<0){assert.ok(!r.bridgeIds.includes(id));return;}
    const p=r.parent[s];assert.equal(r.low[s]===r.discover[s],r.low[s]>r.discover[p]);assert.equal(r.bridgeIds.includes(id),r.low[s]===r.discover[s]);});}}
});
test('decreasing finish time is a topological order of every DAG on up to 4 vertices',()=>{
 for(let n=1;n<=4;n++){const arcs=[];for(let u=0;u<n;u++)for(let v=u+1;v<n;v++)arcs.push([u,v]);
  for(let mask=0;mask<(1<<arcs.length);mask++){const perm=[...Array(n).keys()].reverse(),edges=arcs.filter((_,i)=>mask&(1<<i)).map(([u,v])=>[perm[u],perm[v]]);
   const a=analyzeDirectedDFS(n,edges);assert.equal(a.hasCycle,false);
   const order=[...Array(n).keys()].sort((x,y)=>a.finish[y]-a.finish[x]),pos=[];order.forEach((v,i)=>pos[v]=i);
   for(const [u,v] of edges)assert.ok(pos[u]<pos[v]);}}
});
test('the page states its notation and orders DFS, edge types, biconnectivity and Euler tours',async()=>{
 const {readFileSync}=await import('node:fs');
 const html=readFileSync(new URL('../site/visualizations/graph-structure.html',import.meta.url),'utf8'),text=html.replace(/<script[\s\S]*?<\/script>/g,'');
 assert.match(text,/<p class="notation" id="notation"><strong>Notation\.<\/strong>[^<]*d\(v\) is the discovery time/);
 assert.equal((text.match(/\bv\.d\b/g)||[]).length,1,'the CLRS dot form is mentioned once');
 const order=['id="dfs-procedure"','id="dfs"','id="edge-types"','id="dfs-topological"','id="structure"','id="biconnectivity"','id="low"','id="articulation"','id="bridges"','id="euler"'].map(x=>text.indexOf(x));
 assert.ok(order.every(i=>i>0));assert.deepEqual([...order].sort((a,b)=>a-b),order);
 assert.match(text,/low\(s\) &ge; d\(v\)/);assert.match(text,/low\(s\) = d\(s\)/);assert.match(text,/low\(s\) &gt; d\(v\)/);
 assert.match(text,/href="\.\/graph-traversal\.html#topological"/);
});
