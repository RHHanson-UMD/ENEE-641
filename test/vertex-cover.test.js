import test from 'node:test';
import assert from 'node:assert/strict';
import {approxVertexCover,optimumCover,isCover,validateGraph} from '../site/visualizations/vertex-cover-engine.js';
import {readFileSync} from "node:fs";
const cases=[
  ['path',5,[[0,1],[1,2],[2,3],[3,4]],2],
  ['triangle',3,[[0,1],[1,2],[0,2]],2],
  ['star',5,[[0,1],[0,2],[0,3],[0,4]],1],
  ['even cycle',6,[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]],3],
  ['edgeless',3,[],0]
];
for(const [name,n,edges,expected] of cases) test(name+' independent optimum and 2-approx bound',()=>{
  const opt=optimumCover(n,edges),out=approxVertexCover(n,edges);
  assert.equal(opt.length,expected);
  assert.equal(isCover(n,edges,out.cover),true);
  assert.ok(out.cover.length<=2*expected);
  assert.equal(out.cover.length,2*out.matching.length);
  assert.equal(new Set(out.matching.flatMap(i=>edges[i])).size,2*out.matching.length);
});
test('changing tie break still returns valid cover',()=>{
const edges=[[0,1],[1,2],[2,3],[3,4]];
for(let first=0;first<edges.length;first++){
 const order=[first,...edges.map((_,i)=>i).filter(i=>i!==first)];
 const out=approxVertexCover(5,edges,order);
 assert.ok(isCover(5,edges,out.cover));
 assert.ok(out.cover.length<=4);
}
});
test('invalid self loop rejected',()=>assert.throws(()=>validateGraph(2,[[0,0]])));
test("tree worked example: leaf-parent greedy is exact and the 2-approximation can reach 2x",()=>{
 // Vertices 1..9 stored zero-based: edges 1-2, 2-3, 3-4, 4-5, 5-6, 6-7, 4-8, 8-9.
 const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[3,7],[7,8]];
 assert.deepEqual(optimumCover(9,edges).length,4);
 assert.ok(isCover(9,edges,[1,3,5,7]));
 // Choosing 1-2, 3-4, 6-7, 8-9 first gives eight vertices.
 const out=approxVertexCover(9,edges,[0,2,5,7,1,3,4,6]);
 assert.equal(out.cover.length,8);assert.ok(isCover(9,edges,out.cover));
});
test("vertex-cover page: trees, then the algorithm, then Theorem 35.1, then the pitfall",()=>{
 const html=readFileSync(new URL("../site/visualizations/vertex-cover.html",import.meta.url),"utf8");
 const at=s=>{const i=html.indexOf(s);assert.ok(i>=0,s);return i;};
 assert.ok(at("id=\"tree\"")<at("id=\"algorithm\"")&&at("id=\"algorithm\"")<at("id=\"graph\"")&&at("id=\"graph\"")<at("Theorem 35.1 (CLRS 3e)")&&at("Theorem 35.1 (CLRS 3e)")<at("Pitfall: a worst-case factor"));
});
