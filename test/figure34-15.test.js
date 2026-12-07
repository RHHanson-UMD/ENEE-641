import test from 'node:test';
import assert from 'node:assert/strict';
import {figureGraphs,validateUndirected,complementEdges,analyzeComplementCover,findClique,isClique} from '../site/visualizations/figure34-15-engine.js';

test('default graph: an original seven-vertex example in the style of Figure 34.15',()=>{
 const g=figureGraphs.default,result=analyzeComplementCover(g,g.initialClique);
 assert.equal(g.id,'original-clique-cover');
 assert.match(g.provenance,/^Original example in the style of CLRS 2nd ed\., Fig\. 34\.15/);
 assert.equal(validateUndirected(g),true);
 assert.equal(g.labels.length,7);assert.equal(g.edges.length,12);
 assert.equal(result.clique,true);assert.equal(result.cover,true);
 assert.equal(result.cliqueSize,4);assert.equal(result.coverSize,3);
 assert.deepEqual(g.initialClique.map(i=>g.labels[i]),['b','c','e','g']);
 assert.deepEqual(result.coverVertices.map(i=>g.labels[i]),['a','d','f']);
 assert.equal(complementEdges(g).length,21-12);
 // The 4-clique is the largest and the only one.
 assert.equal(findClique(g,5),null);
 const n=g.labels.length;let fours=0;
 for(let m=0;m<1<<n;m++){const s=[...Array(n).keys()].filter(i=>m>>i&1);if(s.length===4&&isClique(g,s))fours++;}
 assert.equal(fours,1);
 // The pitfall on the page: the triangle {a, b, c} is a smaller clique whose complement cover has size 4.
 const tri=analyzeComplementCover(g,[0,1,2]);
 assert.equal(tri.clique,true);assert.equal(tri.cover,true);
 assert.deepEqual(tri.coverVertices.map(i=>g.labels[i]),['d','e','f','g']);
});

test('Figure 34.15 reduction equivalence for all 2^7 candidate subsets',()=>{
 const g=figureGraphs.default,n=g.labels.length;
 for(let mask=0;mask<(1<<n);mask++){
  const chosen=Array.from({length:n},(_,i)=>i).filter(i=>mask&(1<<i));
  const r=analyzeComplementCover(g,chosen);
  assert.equal(r.clique,r.cover,JSON.stringify(chosen));
  assert.equal(r.cliqueSize+r.coverSize,n);
 }
});

test('practice examples have different clique sizes and keep equivalence',()=>{
 for(const [id,expected] of [['pendant',3],['cycle',2]]){
  const g=figureGraphs[id],r=analyzeComplementCover(g,g.initialClique);
  assert.equal(validateUndirected(g),true);
  assert.equal(r.clique,true);assert.equal(r.cover,true);
  assert.equal(findClique(g,expected)?.length,expected);
  assert.equal(findClique(g,expected+1),null);
 }
});

test('bad clique selection exposes uncovered complement edge',()=>{
 const g=figureGraphs.default,r=analyzeComplementCover(g,[0,1,2,3]);
 assert.equal(r.clique,false);assert.equal(r.cover,false);
});

test('graph validation catches duplicates, self-loops, missing endpoints',()=>{
 const labels=['a','b','c'],positions=[[0,0],[1,0],[2,0]];
 assert.throws(()=>validateUndirected({labels,positions,edges:[[0,1],[1,0]]}),/Duplicate/);
 assert.throws(()=>validateUndirected({labels,positions,edges:[[0,0]]}),/Invalid edge/);
 assert.throws(()=>validateUndirected({labels,positions,edges:[[0,3]]}),/Invalid edge/);
});
