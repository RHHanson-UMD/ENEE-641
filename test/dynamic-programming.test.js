import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {matrixChain,bruteMatrixChain,lcs,bruteLcsLength,isSubsequence} from '../site/visualizations/dynamic-programming-engine.js';
const page=readFileSync(new URL('../site/visualizations/dynamic-programming.html',import.meta.url),'utf8');
const SIX=[18,6,30,12,24,8,20],SMALL=[12,40,6,50],X='CADBACD',Y='DCBADC';
test('default six-matrix chain: total cost, m[2,5] tie and s[2,5]',()=>{
 const r=matrixChain(SIX);
 assert.equal(r.cost,8160);assert.equal(bruteMatrixChain(SIX),8160);
 assert.equal(r.parenthesization,'(A1 × (((A2 × A3) × (A4 × A5)) × A6))');
 assert.equal(r.stages.length,6);
 const cell=r.stages[3].updates.find(u=>u.i===1&&u.j===4);
 assert.deepEqual(cell.candidates.map(c=>c.value),[6624,5040,5040]);
 assert.equal(cell.best,5040);assert.equal(cell.k+1,3,'ties keep the smallest k');
 assert.equal(r.stages.at(-1).cost[1][4],5040);
});
test('matrix-chain simple pairs and three matrices',()=>{
 assert.equal(matrixChain([10,20]).cost,0);
 const r=matrixChain(SMALL);
 assert.equal(r.cost,6480);assert.equal(bruteMatrixChain(SMALL),6480);
 assert.equal(r.parenthesization,'((A1 × A2) × A3)');
});
test('matrix-chain independent cost oracle across short dimensions',()=>{
 const cases=[[3,5,7,2,4],[8,4,2,7],[2,10,2,10,2],[6,7,9,3,5,4]];
 for(const p of cases)assert.equal(matrixChain(p).cost,bruteMatrixChain(p));
});
test('default LCS example: length four, valid reconstruction, one of several LCSs',()=>{
 const r=lcs(X,Y);
 assert.equal(r.length,4);assert.equal(r.sequence,'CADC');
 assert.ok(isSubsequence(r.sequence,X));assert.ok(isSubsequence(r.sequence,Y));
 assert.equal(bruteLcsLength(X,Y),4);
 for(const z of ['CADC','CBAC','CBAD','DBAC','DBAD']){assert.ok(isSubsequence(z,X)&&isSubsequence(z,Y),z)}
 assert.equal(r.stages.length,X.length+1);
 assert.ok(r.stages.at(-1).table[0].every(v=>v===0)&&r.stages.at(-1).table.every(row=>row[0]===0));
});
test('LCS oracle for diverse edge cases',()=>{
 for(const [x,y] of [['','ABC'],['ABC',''],['ABC','ABC'],['ABCD','WXYZ'],['AAAB','ABA'],['GAC','AGCAT']]){
  const r=lcs(x,y);
  assert.equal(r.length,bruteLcsLength(x,y));
  assert.ok(isSubsequence(r.sequence,x));assert.ok(isSubsequence(r.sequence,y));
 }
});
test('invalid dimensions rejected',()=>assert.throws(()=>matrixChain([10,0,5])));
test('page defaults match the tested engine examples',()=>{
 assert.ok(page.includes('const formats={six:['+SIX.join(',')+'],small:['+SMALL.join(',')+']};'));
 assert.ok(page.includes('<option value="six">Six matrices: '+SIX.join(',')+'</option>'));
 assert.ok(page.includes('<option value="small">Three matrices: '+SMALL.join(',')+'</option>'));
 assert.ok(page.includes('id="x" maxlength="30" value="'+X+'"')&&page.includes('id="y" maxlength="30" value="'+Y+'"'));
 assert.ok(page.includes("$('x').value='"+X+"';$('y').value='"+Y+"';"));
});
test('page develops substructure, recurrence, table and proofs',()=>{
 for(const id of ['history','substructure','matrix-chain','lcs','proof'])assert.ok(page.includes('id="'+id+'"'),id);
 const order=['id="history"','id="substructure"','id="matrix-chain"','id="lcs"','id="proof"'].map(x=>page.indexOf(x));
 assert.deepEqual([...order].sort((a,b)=>a-b),order,'history, substructure, matrix chain, LCS, proofs');
 for(const text of ['class="notation"','log means log<sub>2</sub>','Ω(4<sup>n</sup>/n<sup>3/2</sup>)','Theorem 15.1','zoom on the middle','induction on i + j','anti-diagonal','↖','Θ(n<sup>3</sup>)'])assert.ok(page.includes(text),text);
});
