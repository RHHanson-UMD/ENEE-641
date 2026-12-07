import test from 'node:test';import assert from 'node:assert/strict';import {doublingTrace} from '../site/visualizations/amortized-engine.js';
test('dynamic array aggregate copies grow linearly',()=>{
 for(const n of [0,1,2,3,4,5,16,17,63,1000]){const x=doublingTrace(n);assert.equal(x.used,n);assert.ok(x.totalCopies<2*n||n===0);assert.ok(x.totalWork<3*n||n===0);assert.ok(x.steps.every((s,i)=>s.used===i+1&&s.capacity>=s.used));}});
test('new capacity is doubled only on full insert',()=>{
 let a=doublingTrace(5);assert.deepEqual(a.steps.map(x=>x.copied),[0,1,2,0,4]);assert.equal(a.totalCopies,7);assert.throws(()=>doublingTrace(-1));});

test('binary counter exact flips and bounded amortized cost',async()=>{
 const {binaryCounterTrace}=await import('../site/visualizations/amortized-engine.js');
 const r=binaryCounterTrace(4,7);
 assert.deepEqual(r.steps.map(x=>x.flips),[1,2,1,3,1,2,1]);
 assert.equal(r.finalBits,'0111');assert.equal(r.totalFlips,11);
 assert.ok(r.steps.every(x=>x.amortizedCost===2&&x.potential>=0));
 for(let width=1;width<=9;width++)for(const n of [0,1,2,3,7,15,31,63,127].filter(x=>x<(2**width))){
  const q=binaryCounterTrace(width,n);assert.equal(q.finalBits,n.toString(2).padStart(width,'0'));
  assert.ok(q.totalFlips<=2*n);
 }
 assert.throws(()=>binaryCounterTrace(3,8));assert.throws(()=>binaryCounterTrace(0,1));
});

test('BUILD-MAX-HEAP token argument comes first and points to the heapsort page',async()=>{
 const {readFileSync}=await import('node:fs');
 const page=readFileSync(new URL('../site/visualizations/amortized.html',import.meta.url),'utf8');
 const text=page.replace(/<script[\s\S]*?<\/script>/g,'').replace(/<[^>]+>/g,' ');
 const first=page.indexOf('<section');assert.equal(first,page.indexOf('<section class="panel" id="build-heap-tokens">'));
 assert.ok(text.includes('First amortized example: BUILD-MAX-HEAP is linear'));
 assert.ok(page.includes('href="./heapsort.html"'));
 for(const s of ['$2 on each internal node','at least $h remains','2h + 2','at most h + 1','1-based arrays','base 2'])assert.ok(text.includes(s),s);
 assert.ok(page.includes('id="binary-counter"'));
});
test('independent check: total MAX-HEAPIFY heights never exceed the $2-per-internal-node deposit',()=>{
 const height=(i,n)=>{let h=0;while(2*i<=n){i*=2;h++;}return h;};
 for(let n=1;n<=600;n++){let spent=0;for(let i=1;i<=Math.floor(n/2);i++)spent+=height(i,n);assert.ok(spent<=2*Math.floor(n/2),String(n));}
 for(let H=0;H<=9;H++){const n=2**(H+1)-1;let spent=0;for(let i=1;i<=n;i++)spent+=height(i,n);assert.equal(2*Math.floor(n/2)-spent,H);}
});
