import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {heapSortTrace,stableCountingSort,stableRadixSort,bucketSort,bstInsert,bstInorder,bstSearchPath,bstDelete,bstHeight} from '../site/visualizations/early-chapters-engine.js';
test('heap trace: source initial input, max heap and sorted result',()=>{
 const s=[12,5,17,3,9,14,1,20,6,11],t=heapSortTrace(s);
 assert.deepEqual(t.sorted,[1,3,5,6,9,11,12,14,17,20]);assert.deepEqual(s,[12,5,17,3,9,14,1,20,6,11]);
 for(let i=1;i<t.build.length;i++)assert.ok(t.build[Math.floor((i-1)/2)]>=t.build[i]);assert.ok(t.steps.length>10);
});
test('heap counterexamples: duplicates, empty, bad input',()=>{assert.deepEqual(heapSortTrace([4,4,-1,2]).sorted,[-1,2,4,4]);assert.deepEqual(heapSortTrace([]).sorted,[]);assert.throws(()=>heapSortTrace([Infinity]));});
test('counting sort stable equal-key records and invalid input',()=>{
 const r=[{key:2,id:'A'},{key:0,id:'B'},{key:2,id:'C'},{key:1,id:'D'}];
 assert.deepEqual(stableCountingSort(r,2).sorted.map(x=>x.id),['B','D','A','C']);assert.throws(()=>stableCountingSort([{key:-1}],2));});
test('radix sort preserves numeric order for multiple digits and repeated keys',()=>{
 assert.deepEqual(stableRadixSort([512,284,739,106,645,371,958],10).sorted,[106,284,371,512,645,739,958]);
 assert.deepEqual(stableRadixSort([10,0,10,1],2).sorted,[0,1,10,10]);
 assert.throws(()=>stableRadixSort([-1]));});
test('bucket sort correct and rejects invalid range',()=>{assert.deepEqual(bucketSort([.5,.01,.99,.3]).sorted,[.01,.3,.5,.99]);assert.throws(()=>bucketSort([1]));});
test('BST insertion, search, successor deletion, duplicates and full deletion',()=>{
 let r=null;for(const k of [10,5,15,12,18,5])r=bstInsert(r,k);
 assert.deepEqual(bstInorder(r),[5,5,10,12,15,18]);
 assert.deepEqual(bstSearchPath(r,12),{found:true,path:[10,15,12]});assert.equal(bstSearchPath(r,99).found,false);
 r=bstDelete(r,10);assert.deepEqual(bstInorder(r),[5,5,12,15,18]);
 for(const k of [5,5,12,15,18])r=bstDelete(r,k);assert.equal(r,null);assert.equal(bstHeight(null),-1);
});

// Page structure: notation, order of development and the claims each page states.
const page=name=>readFileSync(new URL('../site/visualizations/'+name+'.html',import.meta.url),'utf8');
const ENT={minus:'−',alpha:'α',Theta:'Θ',Omega:'Ω',Sigma:'Σ',middot:'·',le:'≤',ge:'≥',ne:'≠',sup2:'²',rsquo:'’',ldquo:'“',rdquo:'”',hellip:'…',lfloor:'⌊',rfloor:'⌋',lceil:'⌈',rceil:'⌉',infin:'∞',radic:'√',equiv:'≡',isin:'∈',rarr:'→',prime:'′',asymp:'≈',sect:'§',lt:'<',gt:'>',amp:'&'};
const visible=html=>html.replace(/<script[\s\S]*?<\/script>/g,' ').replace(/<style[\s\S]*?<\/style>/g,' ').replace(/<[^>]+>/g,'').replace(/&([A-Za-z0-9]+);/g,(m,e)=>ENT[e]??' ');
const inOrder=(html,ids)=>{const at=ids.map(id=>html.indexOf('id="'+id+'"'));assert.ok(at.every(x=>x>=0),'missing id in '+ids.join(','));for(let i=1;i<at.length;i++)assert.ok(at[i-1]<at[i],ids[i-1]+' before '+ids[i]);};
const BANNED=/\b(the course|the instructor|in class|in lecture|lectures?|slides|syllabus)\b/i;
for(const name of ['heapsort','linear-sorting','bst']){
 test(name+' page: notation line and neutral wording',()=>{
  const h=page(name),v=visible(h);
  assert.match(h,/<p class="notation-line"><strong>Notation\.<\/strong> This page uses/);
  assert.match(v,/1-based arrays/);assert.match(v,/log means log base 2 unless a base is written/);
  assert.doesNotMatch(v,BANNED);
 });
}
test('heapsort page: order of development, infringement, token proof and kept widget',()=>{
 const h=page('heapsort'),v=visible(h);
 inOrder(h,['motivation','array-mapping','max-heap-property','max-heapify','build','linear-build','heapsort','data','priority-queues']);
 for(const id of ['data','run','next','prev','reset','bars','status'])assert.ok(h.includes('id="'+id+'"'),id);
 assert.match(h,/value="12,5,17,3,9,14,1,20,6,11"/);
 assert.match(v,/infringement/);assert.match(v,/a leaf has height 0/);assert.match(h,/href="\.\/amortized\.html"/);
 for(const op of ['MAXIMUM(S)','EXTRACT-MAX(S)','INCREASE-KEY(S, x, k)','INSERT(S, x)'])assert.ok(v.includes(op),op);
 // The stated sum: sum over h>=0 of (h+1)/2^h is 4.
 let sum=0;for(let k=0;k<200;k++)sum+=(k+1)/2**k;assert.ok(Math.abs(sum-4)<1e-12);
 // Token argument: BUILD makes fewer than 2n exchanges, and at most n when every level is full.
 let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
 for(let n=1;n<=60;n++){const a=Array.from({length:n},()=>Math.floor(rnd()*50));
  const swaps=heapSortTrace(a).steps.filter(s=>s.stage==='Build max heap — swap').length;
  assert.ok(swaps<2*n,'n='+n);if(((n+1)&n)===0)assert.ok(swaps<=n,'full n='+n);}
 for(const n of [3,7,15,31]){const a=Array.from({length:n},(_,i)=>i);
  assert.ok(heapSortTrace(a).steps.filter(s=>s.stage==='Build max heap — swap').length<=n);}
});
test('linear-sorting page: lower bound first, stability, Lemma 8.3, base-n and bucket claims',()=>{
 const h=page('linear-sorting'),v=visible(h);
 inOrder(h,['lower-bound','count','radix','bucket']);
 assert.match(v,/Theorem 8\.1/);assert.match(v,/Lemma 8\.3/);assert.match(v,/right to left/);assert.match(v,/E\[ni²\] = 2 − 1\/n/);
 assert.ok(h.includes('value="2,0,2,1,0,2"')&&h.includes('value="512,284,739,106,645,371,958"')&&h.includes('value="0.13,0.91,0.24,0.22,0.72"'));
 // Base-8 example: keys below 64 take exactly two passes; 45 and 13 share low digit 5.
 assert.equal(45,5*8+5);assert.equal(13,1*8+5);
 const r=stableRadixSort([45,13,60,7,33,13,2,51],8);assert.equal(r.rounds.length,2);assert.deepEqual(r.sorted,[2,7,13,13,33,45,51,60]);
 assert.equal(stableRadixSort([63],2).rounds.length,6);
 // E[n_i^2] = 2 - 1/n, by exact enumeration of all n^n bucket assignments.
 for(let n=1;n<=6;n++){let total=0,count=n**n;for(let c=0;c<count;c++){let x=c,n0=0;for(let j=0;j<n;j++){if(x%n===0)n0++;x=Math.floor(x/n);}total+=n0*n0;}
  assert.ok(Math.abs(total/count-(2-1/n))<1e-12,'n='+n);}
 // log(n!) >= (n/2) log(n/2) for the lower-bound step.
 for(let n=2;n<=60;n++){let lf=0;for(let i=2;i<=n;i++)lf+=Math.log2(i);assert.ok(lf>=(n/2)*Math.log2(n/2)-1e-9);}
});
test('bst page: property, inorder induction, successor, four deletion cases, Theorem 12.4',()=>{
 const h=page('bst'),v=visible(h);
 inOrder(h,['initial','bst-property','inorder','successor','deletion','random-bst']);
 assert.match(h,/value="10,5,15,12,18,5"/);
 assert.match(v,/T\(n\) = T\(k\) \+ T\(n − k − 1\) \+ d/);assert.match(v,/T\(m\) = m·d/);
 assert.match(v,/TRANSPLANT/);assert.match(v,/Theorem 12\.4/);assert.match(v,/PREORDER/);assert.match(v,/hashing cannot answer/);
});
test('bstDelete moves nodes, not keys: cases (a)-(d) keep satellite data with its key',()=>{
 const build=keys=>{let r=null;for(const k of keys)r=bstInsert(r,k);return r;};
 const nodes=r=>r?[...nodes(r.left),r,...nodes(r.right)]:[];
 const tag=r=>{for(const x of nodes(r))x.data='d'+x.key;return r;};
 const valid=r=>{const ok=(x,lo,hi)=>!x||(x.key>=lo&&x.key<=hi&&ok(x.left,lo,x.key)&&ok(x.right,x.key,hi));return ok(r,-Infinity,Infinity);};
 // (d): successor 12 is deeper than the right child 15; node 12 itself becomes the root.
 let r=tag(build([10,5,15,12,18,5]));const n12=nodes(r).find(x=>x.key===12);
 r=bstDelete(r,10);assert.equal(r,n12);assert.equal(r.data,'d12');assert.deepEqual(bstInorder(r),[5,5,12,15,18]);
 // (c): successor is the right child.
 r=tag(build([20,10,30,40]));const n30=r.right,n10=r.left;r=bstDelete(r,20);assert.equal(r,n30);assert.equal(r.left,n10);assert.deepEqual(bstInorder(r),[10,30,40]);
 // (a) and (b): the child subtree moves up unchanged.
 r=tag(build([20,30,25]));const sub=r.right;assert.equal(bstDelete(r,20),sub);
 r=tag(build([20,10,5]));const left=r.left;assert.equal(bstDelete(r,20),left);
 // Random checks against a sorted-multiset oracle: every surviving node keeps its own data.
 let seed=11;const rnd=m=>(seed=(seed*1103515245+12345)%2147483648)%m;
 for(let trial=0;trial<200;trial++){const keys=Array.from({length:1+rnd(14)},()=>rnd(12));r=tag(build(keys));let bag=[...keys].sort((a,b)=>a-b);
  for(let s=0;s<keys.length;s++){const k=keys[rnd(keys.length)];r=bstDelete(r,k);const i=bag.indexOf(k);if(i>=0)bag.splice(i,1);
   assert.deepEqual(bstInorder(r),bag);assert.ok(valid(r));assert.ok(nodes(r).every(x=>x.data==='d'+x.key));}}
});
