import test from 'node:test';
import assert from 'node:assert/strict';
import {graphs,kruskal,prim,exactMstCost,dsu} from '../site/visualizations/mst-engine.js';
for(const [name,g,expected] of [['weighted',graphs.weighted,13],['tied',graphs.tied,3],['bridge',graphs.bridge,11]]){
 test(name+': two greedy algorithms equal independent exact minimum',()=>{
  const oracle=exactMstCost(g.n,g.edges),k=kruskal(g.n,g.edges),p=prim(g.n,g.edges);
  assert.equal(oracle,expected);assert.equal(k.cost,expected);assert.equal(p.cost,expected);
  assert.equal(k.chosen.length,g.n-1);assert.equal(p.chosen.length,g.n-1);
  assert.equal(k.connected,true);assert.equal(p.connected,true);
 });
}
test('Kruskal rejects a cycle edge',()=>{
 const r=kruskal(graphs.tied.n,graphs.tied.edges);
 assert.ok(r.steps.some(s=>!s.accepted));
});
test('negative edge weights are allowed in MST',()=>{
 const edges=[[0,1,-5],[1,2,1],[0,2,3]];
 assert.equal(kruskal(3,edges).cost,-4);
 assert.equal(prim(3,edges).cost,-4);
 assert.equal(exactMstCost(3,edges),-4);
});
test('disconnected graph returns incomplete forest and infinite exact spanning cost',()=>{
 const edges=[[0,1,1],[2,3,2]];
 assert.equal(kruskal(4,edges).connected,false);
 assert.equal(prim(4,edges).connected,false);
 assert.equal(exactMstCost(4,edges),Infinity);
});
test('reject self loops and duplicate undirected arcs',()=>{
 assert.throws(()=>kruskal(3,[[0,0,1]]));
 assert.throws(()=>prim(3,[[0,1,1],[1,0,1]]));
});

// Independent check of the union-by-height lemma used on the page: a tree with i elements has height at most ceil(log2 i).
test('union by height: every tree with i elements has height at most ceil(log i)',()=>{
 let seed=12345;const rand=k=>{seed=(seed*1103515245+12345)%2147483648;return seed%k;};
 for(let trial=0;trial<200;trial++){
  const n=2+rand(40),T=Array.from({length:n},(_,v)=>v),height=Array(n).fill(0),size=Array(n).fill(1);
  const find=v=>{while(T[v]!==v)v=T[v];return v;};
  const depth=v=>{let d=0;while(T[v]!==v){v=T[v];d++;}return d;};
  for(let step=0;step<3*n;step++){
   let a=find(rand(n)),b=find(rand(n));if(a===b)continue;
   if(height[a]>height[b])[a,b]=[b,a];
   T[a]=b;size[b]+=size[a];if(height[a]===height[b])height[b]++;
   const realHeight=Math.max(...Array.from({length:n},(_,v)=>find(v)===b?depth(v):0));
   assert.equal(realHeight,height[b]);
   assert.ok(height[b]<=Math.ceil(Math.log2(size[b])),'height '+height[b]+' with '+size[b]+' elements');
  }
 }
});
test('the page states its notation and develops trees, the cut property, the algorithms, union-find and running times in order',async()=>{
 const {readFileSync}=await import('node:fs');
 const html=readFileSync(new URL('../site/visualizations/mst.html',import.meta.url),'utf8'),text=html.replace(/<script[\s\S]*?<\/script>/g,'');
 assert.match(text,/<p class="notation" id="notation"><strong>Notation\.<\/strong>[^<]*n = \|V\| and m = \|E\|/);
 assert.equal((text.match(/v\.key/g)||[]).length,1,'the CLRS dot form is mentioned once');
 const order=['id="trees"','id="cut-property"','id="algorithms"','id="union-find"','id="running-times"'].map(x=>text.indexOf(x));
 assert.ok(order.every(i=>i>0));assert.deepEqual([...order].sort((a,b)=>a-b),order);
 assert.match(text,/Theorem 23\.1/);assert.match(text,/O\(m log n\)/);
 assert.match(text,/href="https:\/\/jeffe\.cs\.illinois\.edu\/teaching\/algorithms\/"/);
});

test('engine union-find: union by height keeps every tree height at most floor(log2 n)',()=>{
 let seed=7;const rand=k=>{seed=(seed*1103515245+12345)%2147483648;return seed%k;};
 for(const n of [1,2,3,5,8,13,33,64,100]){
  const s=dsu(n);
  const depth=v=>{let d=0;while(s.parent[v]!==v){v=s.parent[v];d++;}return d;};
  for(let t=0;t<4*n;t++){
   s.join(rand(n),rand(n));
   const size=new Map();for(let v=0;v<n;v++){const r=s.find(v);size.set(r,(size.get(r)||0)+1);}
   for(let v=0;v<n;v++){const r=s.find(v);assert.ok(depth(v)<=Math.floor(Math.log2(size.get(r))),`n=${n}`);assert.ok(s.height[r]<=Math.floor(Math.log2(n)));}
  }
  const before=s.parent.slice();for(let v=0;v<n;v++)s.find(v);assert.deepEqual(s.parent,before);
 }
});
