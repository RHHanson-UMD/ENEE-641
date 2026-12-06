import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeUndirected,removalEffect,eulerTrace,checkEulerTraversal} from '../site/visualizations/graph-structure-engine.js';
import {STRUCTURE_EXAMPLES} from '../site/visualizations/structure-examples.js';

function* graphs(maxN){
 for(let n=1;n<=maxN;n++){const pairs=[];for(let u=0;u<n;u++)for(let v=u+1;v<n;v++)pairs.push([u,v]);
  for(let mask=0;mask<1<<pairs.length;mask++)yield [n,pairs.filter((_,i)=>mask>>i&1)];}
}
// Independent walk checker for the oracle (not the engine's checkEulerTraversal).
function walkUsesEveryEdgeOnce(edges,walk){
 const left=new Map();for(const [u,v] of edges){const k=Math.min(u,v)+'-'+Math.max(u,v);left.set(k,(left.get(k)||0)+1);}
 for(let i=1;i<walk.length;i++){const k=Math.min(walk[i-1],walk[i])+'-'+Math.max(walk[i-1],walk[i]);if(!left.get(k))return false;left.set(k,left.get(k)-1);}
 return [...left.values()].every(x=>x===0)&&walk.length===edges.length+1;
}
function connectedNonisolated(n,edges){
 const deg=Array(n).fill(0),seen=Array(n).fill(false);for(const [u,v] of edges){deg[u]++;deg[v]++;}
 const s=deg.findIndex(d=>d>0);if(s<0)return true;const q=[s];seen[s]=true;
 for(let i=0;i<q.length;i++)for(const [u,v] of edges){for(const [a,b] of [[u,v],[v,u]])if(a===q[i]&&!seen[b]){seen[b]=true;q.push(b);}}
 return deg.every((d,v)=>d===0||seen[v]);
}

test('removal effect agrees with the low-link results and its own rule, for every graph on up to 5 vertices',()=>{
 for(const [n,edges] of graphs(5)){
  const r=analyzeUndirected(n,edges);
  for(let v=0;v<n;v++){
   const e=removalEffect(n,edges,{vertex:v});
   assert.equal(e.disconnects,r.articulation.includes(v));assert.equal(e.component[v],-1);
   if(e.reason.rule==='root')assert.equal(e.disconnects,e.reason.children.length>=2,'root rule');
   else{assert.equal(e.disconnects,e.reason.child!==null,'non-root rule');if(e.reason.child!==null)assert.ok(e.reason.lowChild>=e.reason.discover);}
  }
  edges.forEach((_,id)=>{
   const e=removalEffect(n,edges,{edge:id});
   assert.equal(e.disconnects,r.bridgeIds.includes(id));
   assert.equal(e.disconnects,e.reason.rule==='tree'&&e.reason.lowChild>e.reason.discoverParent,'bridge rule');
   const [a,b]=edges[id];assert.equal(e.component[a]!==e.component[b],e.disconnects);
  });
 }
 assert.throws(()=>removalEffect(3,[[0,1]],{vertex:3}));assert.throws(()=>removalEffect(3,[[0,1]],{edge:1}));
});

test('Euler construction: the right kind for every graph on up to 6 vertices, and a route using each edge once',()=>{
 for(const [n,edges] of graphs(6)){
  const deg=Array(n).fill(0);for(const [u,v] of edges){deg[u]++;deg[v]++;}
  const odd=deg.filter(d=>d%2).length,conn=connectedNonisolated(n,edges);
  const expected=!conn?null:odd===0?'tour':odd===2?'trail':null,t=eulerTrace(n,edges);
  assert.equal(t.kind,expected);
  assert.equal(analyzeUndirected(n,edges).euler!==null,expected==='tour');
  if(!expected||!edges.length)continue;
  assert.ok(walkUsesEveryEdgeOnce(edges,t.path),'route uses every edge exactly once');
  assert.equal(t.path[0]===t.path.at(-1),expected==='tour');
  if(expected==='trail')assert.ok(deg[t.path[0]]%2&&deg[t.path.at(-1)]%2,'a trail runs between the odd vertices');
  assert.equal(t.steps.filter(s=>s.action==='traverse').length,edges.length);
  assert.deepEqual([...t.steps.at(-1).done].reverse(),t.path);
  assert.equal(checkEulerTraversal(n,edges,t.path).kind,expected);
  assert.equal(checkEulerTraversal(n,edges,[...t.path].reverse()).kind,expected,'the reverse route is also valid');
 }
});

test('the traversal checker names the first problem',()=>{
 const e=[[0,1],[1,2],[2,3],[3,0],[0,2]];
 assert.deepEqual(checkEulerTraversal(4,e,[0,1,2,3,0,2]),{kind:'trail',problem:null});
 assert.match(checkEulerTraversal(4,e,[0,1,3]).problem,/Step 2: 1 and 3 are not joined/);
 assert.match(checkEulerTraversal(4,e,[0,1,0]).problem,/Step 2: edge 1–0 is used a second time/);
 assert.match(checkEulerTraversal(4,e,[0,1,2,0]).problem,/Edges never used: 2–3, 3–0/);
 assert.match(checkEulerTraversal(4,e,[0,9]).problem,/Use vertex numbers 0–3/);
 assert.equal(checkEulerTraversal(4,e,[0]).kind,null);
});

test('examples: an original default and practice graphs with the properties they describe',()=>{
 const by=id=>STRUCTURE_EXAMPLES.find(x=>x.id===id),an=x=>analyzeUndirected(x.n,x.edges);
 assert.equal(STRUCTURE_EXAMPLES[0].id,'tail');assert.match(STRUCTURE_EXAMPLES[0].provenance,/^Original example in the style of /);
 assert.ok(STRUCTURE_EXAMPLES.length>=3);
 assert.ok(an(by('tail')).bridgeIds.length>0&&an(by('tail')).articulation.length>0);
 assert.ok(an(by('bowtie')).articulation.length>0&&an(by('bowtie')).bridgeIds.length===0&&eulerTrace(5,by('bowtie').edges).kind==='tour');
 const k=by('kite');assert.equal(an(k).articulation.length+an(k).bridgeIds.length,0);assert.equal(eulerTrace(k.n,k.edges).kind,'trail');
 assert.equal(eulerTrace(4,by('cycle').edges).kind,'tour');assert.equal(eulerTrace(6,by('disjoint').edges).kind,null);
});

test('the page wires removal, Euler stepping and checking',()=>{
 const html=readFileSync(new URL('../site/visualizations/graph-structure.html',import.meta.url),'utf8');
 assert.match(html,/import\{analyzeUndirected,dfsTrace,removalEffect,eulerTrace,checkEulerTraversal\}from'\.\/graph-structure-engine\.js'/);
 assert.match(html,/from'\.\/structure-examples\.js'/);
 for(const id of ['remove','removal-out','euler-prev','euler-next','euler-end','euler-step','candidate','check','check-out'])assert.match(html,new RegExp(`id="${id}"`));
 assert.equal((html.match(/>Reset to default example</g)||[]).length,2);
});
