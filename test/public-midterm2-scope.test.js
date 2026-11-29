import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=(name)=>readFileSync(new URL('../site/'+name,import.meta.url),'utf8');
test('public Midterm II site no longer promotes superseded exam coverage',()=>{
 const page=html('reviews/exam-2.html');
 assert.match(page,/Midterm II — Study Scope/);
 assert.match(page,/homework-related/);
 assert.match(page,/bridges, biconnected components and articulation points/);
 assert.match(page,/all-pairs shortest paths/);
 assert.match(page,/Out of scope for this exam/);
 assert.doesNotMatch(page,/APPROX-VERTEX-COVER|TRIM\(|metric-TSP\/MST preorder arguments/);
 assert.doesNotMatch(page,/17-question.*(solution|answer)\s*:/);
 assert.doesNotMatch(page,/localStorage|const problems\s*=/);
});
test('public original practice is separate from protected seventeen-question Revision 2 package',()=>{
 const practice=html('reviews/exam-2-practice.html');
 assert.match(practice,/ORIGINAL PUBLIC PRACTICE/);
 assert.equal((practice.match(/data-practice-question/g)||[]).length,10);
 assert.doesNotMatch(practice,/2025 Midterm II, Problem|reviews\/midterm-2\/index\.html/);
 assert.match(practice,/href="exam-2.html"/);
});
test('homepage points to current scope without exposing protected private route',()=>{
 const main=html('index.html');
 assert.match(main,/MIDTERM II \/ UPDATED STUDY SCOPE/);
 assert.match(main,/href="\.\/reviews\/exam-2.html"/);
 assert.doesNotMatch(main,/reviews\/midterm-2\/index\.html/);
});
