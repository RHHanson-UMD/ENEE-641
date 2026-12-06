// The Exam 1 review's heap and BST examples: recomputed here with code written separately from the site's engines.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildMaxHeap,extractMax} from '../site/reviews/review-engine.js';

const html=readFileSync(new URL('../site/reviews/exam-1.html',import.meta.url),'utf8');
const block=id=>html.match(new RegExp(`<div class="practice" id="${id}">([\\s\\S]*?)</div>`))?.[1]??'';
const list=s=>s.split(',').map(Number);

test('heap example: the stated BUILD-MAX-HEAP result, swap count and first extraction are correct',()=>{
 const text=block('heap-original');assert.match(text,/Original example in the style of the lecture of September 15, 2026/);
 const [input,built,after]=[...text.matchAll(/\[([\d,]+)\]/g)].map(m=>list(m[1]));
 let swaps=0;const heapify=(a,i,n)=>{const l=2*i+1,r=l+1;let m=i;if(l<n&&a[l]>a[m])m=l;if(r<n&&a[r]>a[m])m=r;if(m!==i){[a[i],a[m]]=[a[m],a[i]];swaps++;heapify(a,m,n);}};
 const a=[...input];for(let i=(a.length>>1)-1;i>=0;i--)heapify(a,i,a.length);
 const buildSwaps=swaps;assert.deepEqual(built,a);assert.match(text,new RegExp(`makes ${buildSwaps} swaps`));
 const b=[...a],top=b[0];b[0]=b.pop();heapify(b,0,b.length);assert.match(text,new RegExp(`removes ${top} and`));assert.deepEqual(after,b);
 // The site's engine agrees.
 const e=buildMaxHeap(input);assert.deepEqual(e.heap,a);assert.equal(e.swaps.length,buildSwaps);assert.deepEqual(extractMax(e.heap,1).heap,b);
 // A full heapsort of the input sorts it.
 const c=[...a];for(let n=c.length-1;n>0;n--){[c[0],c[n]]=[c[n],c[0]];heapify(c,0,n);}assert.deepEqual(c,[...input].sort((x,y)=>x-y));
});

test('BST example: both insertion orders give the stated inorder output and heights',()=>{
 const text=block('bst-original');assert.match(text,/Original example in the style of the lecture of September 24, 2026/);
 const orders=[...text.matchAll(/Insert ([\d, ]+) into|and ([\d, ]+) into another/g)].map(m=>list((m[1]??m[2]).replace(/\s/g,'')));
 assert.equal(orders.length,2);
 const insert=(t,k)=>!t?{k,l:null,r:null}:(k<t.k?{...t,l:insert(t.l,k)}:{...t,r:insert(t.r,k)});
 const height=t=>t?1+Math.max(height(t.l),height(t.r)):-1,inorder=t=>t?[...inorder(t.l),t.k,...inorder(t.r)]:[];
 const trees=orders.map(o=>o.reduce(insert,null));
 const stated=list(text.match(/inorder output ([\d,]+)/)[1]);
 for(const t of trees)assert.deepEqual(inorder(t),stated);
 assert.deepEqual(sortedCopy(orders[0]),sortedCopy(orders[1]),'same key set');
 assert.match(text,new RegExp(`first tree has height ${height(trees[0])} and the second height ${height(trees[1])}`));
 assert.notEqual(height(trees[0]),height(trees[1]));
});
function sortedCopy(a){return [...a].sort((x,y)=>x-y);}
