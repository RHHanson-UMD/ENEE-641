import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=(name)=>readFileSync(new URL('../site/'+name,import.meta.url),'utf8');
test('the Midterm II review lists the topics since Exam 1',()=>{
 const page=html('reviews/exam-2.html');
 assert.match(page,/Midterm II review: topics since Exam 1/);
 assert.match(page,/bridges, biconnected components and articulation points/);
 assert.match(page,/all-pairs shortest paths/i);
 assert.match(page,/Floyd–Warshall/);
 assert.doesNotMatch(page,/APPROX-VERTEX-COVER|TRIM\(|metric-TSP\/MST preorder arguments/);
 assert.doesNotMatch(page,/17-question.*(solution|answer)\s*:/);
 assert.doesNotMatch(page,/localStorage|const problems\s*=/);
});
test('the practice page has ten original questions and links back to the review',()=>{
 const practice=html('reviews/exam-2-practice.html');
 assert.match(practice,/ORIGINAL PUBLIC PRACTICE/);
 assert.equal((practice.match(/data-practice-question/g)||[]).length,10);
 assert.doesNotMatch(practice,/2025 Midterm II, Problem|reviews\/midterm-2\/index\.html/);
 assert.match(practice,/href="exam-2.html"/);
});
test('the homepage links the Midterm II review',()=>{
 const main=html('index.html');
 assert.match(main,/MIDTERM II \/ TOPICS SINCE EXAM 1/);
 assert.match(main,/href="\.\/reviews\/exam-2.html"/);
 assert.doesNotMatch(main,/reviews\/midterm-2\/index\.html/);
});
