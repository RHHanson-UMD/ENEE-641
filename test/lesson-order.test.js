// Owner decision: lessons are listed oldest first, so lecture 1 comes first when scrolling.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TOPICS} from '../site/reviews/review-engine.js';

const read=f=>readFileSync(new URL('../site/'+f,import.meta.url),'utf8');
const index=read('index.html');
// Lecture date of each chapter group, as cited on its lesson page (Ch. 17 is placed after Ch. 23, as in the syllabus).
const DATE={1:'09-01',2:'09-01',3:'09-01',4:'09-01',7:'09-01',9:'09-01',6:'09-15',8:'09-17',11:'09-22',12:'09-24',13:'09-29',14:'10-01',18:'10-01',15:'10-06',16:'10-08',23:'10-08',17:'10-08z',22:'10-15',24:'10-29',25:'11-03',34:'11-05',35:'11-17'};

test('index: chapter groups run oldest lecture first',()=>{
 const chapters=[...index.matchAll(/<details class="chapter-group" id="chapter-(\d+)">/g)].map(m=>+m[1]);
 assert.deepEqual([...chapters].sort((a,b)=>a-b),Object.keys(DATE).map(Number).sort((a,b)=>a-b),'every chapter has a date');
 for(let i=1;i<chapters.length;i++)assert.ok(DATE[chapters[i-1]]<=DATE[chapters[i]],`chapter ${chapters[i-1]} before ${chapters[i]}`);
 assert.equal(chapters[0],1);
});

test('index: GPU (November 24) and parallel (December 3) lessons follow the chapters, then the reviews in exam order',()=>{
 const pos=href=>{const i=index.indexOf(`href="${href}"`,index.indexOf('<main'));assert.ok(i>0,href);return i;};
 const seq=['./visualizations/approximation-lab.html#tsp','./visualizations/tiled-matmul.html','./visualizations/gpu-slide-figures.html','./visualizations/systolic-array.html','./visualizations/parallel-algorithms.html','./reviews/exam-1.html','./reviews/exam-2.html','./review.html'];
 for(let i=1;i<seq.length;i++)assert.ok(pos(seq[i-1])<pos(seq[i]),seq[i-1]+' before '+seq[i]);
 assert.ok(index.lastIndexOf('</details>')<pos('./visualizations/tiled-matmul.html'));
});

test('review page topics and the Midterm II explorer list run oldest first',()=>{
 assert.deepEqual(TOPICS.map(t=>t.id),['foundations','sorting','hashing','trees','augmented','dp','greedy','mst','amortized','graphs','paths','np','approx','parallel']);
 const e2=read('reviews/exam-2.html'),at=f=>e2.indexOf(f);
 const seq=['mst.html','graph-traversal.html','graph-structure.html','shortest-paths.html','floyd-warshall.html','reductions-map.html','reliable-paths.html'];
 for(let i=1;i<seq.length;i++)assert.ok(at(seq[i-1])<at(seq[i]),seq[i-1]+' before '+seq[i]);
});
