import test from 'node:test';
import assert from 'node:assert/strict';
import {formulaExamples,formulaSatisfied,reductionGraph,selectedCompatible,findClique,isClique,enumerateAssignments,complementGraph,isVertexCover} from '../site/visualizations/reduction-engine.js';

test('default formula: an original three-clause example in the style of Figure 34.14, with its witness',()=>{
 const d=formulaExamples.default,graph=reductionGraph(d.clauses);
 assert.equal(d.id,'original-3cnf');
 assert.match(d.provenance,/^Original example in the style of CLRS 2nd ed\., Fig\. 34\.14/);
 assert.equal(d.clauses.length,3);assert.ok(d.clauses.every(c=>c.length===3&&new Set(c.map(l=>l.variable)).size===3));
 assert.equal(formulaSatisfied(d.clauses,d.assignment),true);
 const witness=selectedCompatible(graph,d.assignment,d.preferredLiteralIndices);
 assert.deepEqual(witness.map(i=>graph.vertices[i].id),['0:1','1:0','2:0']);
 assert.ok(isClique(graph.vertices,graph.edges,witness));
 // Not every assignment works, so the truth-assignment controls show both outcomes.
 const sat=enumerateAssignments(3).filter(a=>formulaSatisfied(d.clauses,a)).length;
 assert.ok(sat>0&&sat<8);
});

test('all three examples satisfy SAT iff their reduction graph has a clique',()=>{
 for(const example of Object.values(formulaExamples)){
  const graph=reductionGraph(example.clauses);
  const exists=Boolean(findClique(graph,3));
  const assignments=enumerateAssignments(3);
  assert.equal(exists,assignments.some(a=>formulaSatisfied(example.clauses,a)));
  for(const assignment of assignments){
   const selected=selectedCompatible(graph,assignment,example.preferredLiteralIndices);
   if(formulaSatisfied(example.clauses,assignment)){
    assert.equal(selected.length,3);
    assert.ok(isClique(graph.vertices,graph.edges,selected));
   }else assert.deepEqual(selected,[]);
  }
 }
});

test('independent UNSAT practice instance has no clique or complement cover of size 6',()=>{
 const graph=reductionGraph(formulaExamples.impossible.clauses);
 assert.equal(findClique(graph,3),null);
 assert.ok(enumerateAssignments(3).every(a=>!formulaSatisfied(formulaExamples.impossible.clauses,a)));
 const complement=complementGraph(graph);
 // No size-6 vertex cover in complement, equivalent to no 3-clique in G.
 for(let i=0;i<9;i++)for(let j=i+1;j<9;j++)for(let k=j+1;k<9;k++){
  const chosen=new Set([i,j,k]);
  const cover=Array.from({length:9},(_,v)=>v).filter(v=>!chosen.has(v));
  assert.equal(isVertexCover(complement,cover),false);
 }
});

test('every formula example is labelled as original',()=>{
 for(const e of Object.values(formulaExamples))assert.match(e.provenance,/^(Original example in the style of|Independently authored)/,e.id);
});
