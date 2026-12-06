import test from 'node:test';
import assert from 'node:assert/strict';
import {orderTree,osSelect,osRank,intervalTree,intervalSearch,overlaps,keys,intervals} from '../site/visualizations/augmented-trees-engine.js';
import {readFileSync} from 'node:fs';
test('order statistics agree with independent sorted ranks',()=>{
 const tree=orderTree(keys),sorted=[...keys].sort((a,b)=>a-b);
 assert.equal(tree.size,keys.length);
 sorted.forEach((key,i)=>{assert.equal(osSelect(tree,i+1).found,key);assert.equal(osRank(tree,key).rank,i+1)});
 assert.equal(osSelect(tree,0).found,null);assert.equal(osRank(tree,5).rank,null);
});
test('order statistic queries work for shuffled and singleton trees',()=>{
 const tree=orderTree([15,5,7,1,9]);
 assert.deepEqual([1,2,3,4,5].map(k=>osSelect(tree,k).found),[1,5,7,9,15]);
 assert.equal(osRank(orderTree([42]),42).rank,1);
});
test('closed interval overlap includes shared endpoints',()=>{
 assert.equal(overlaps([1,4],[4,6]),true);
 assert.equal(overlaps([1,4],[5,6]),false);
 assert.equal(overlaps([5,6],[1,4]),false);
});
test('interval tree agrees with exhaustive intersection existence',()=>{
 const tree=intervalTree(intervals);
 for(let lo=0;lo<=33;lo++)for(let hi=lo;hi<=33;hi++){
  const result=intervalSearch(tree,[lo,hi]);
  const expected=intervals.some(x=>overlaps(x,[lo,hi]));
  assert.equal(Boolean(result.found),expected,JSON.stringify({lo,hi}));
  if(result.found)assert.ok(overlaps(result.found.interval,[lo,hi]));
 }
});
test('queries return no result for empty intervals',()=>{
 assert.equal(intervalSearch(intervalTree([]),[0,1]).found,null);
});
test('invalid keys and intervals rejected',()=>{
 assert.throws(()=>orderTree([1,1]));
 assert.throws(()=>intervalTree([[9,2]]));
 assert.throws(()=>intervalSearch(null,[5,2]));
});

function withParents(n,p=null){if(n){n.parent=p;withParents(n.left,n);withParents(n.right,n)}return n}
function nodes(n){return n?[...nodes(n.left),n,...nodes(n.right)]:[]}
test('OS-RANK by climbing from x agrees with the downward rank',()=>{
 for(const ks of [keys,[15,5,7,1,9],[42],[3,1,4,6,9,2,8,7,5,10,11]]){
  const tree=withParents(orderTree(ks));
  for(const x of nodes(tree)){
   let r=(x.left?.size||0)+1,y=x;
   while(y.parent){if(y===y.parent.right)r+=(y.parent.left?.size||0)+1;y=y.parent}
   assert.equal(r,osRank(tree,x.key).rank);
  }
 }
});
test('size[x] counts x itself and max[x] is the largest high endpoint in the subtree',()=>{
 for(const x of nodes(orderTree(keys)))assert.equal(x.size,(x.left?.size||0)+(x.right?.size||0)+1);
 for(const x of nodes(intervalTree(intervals))){
  const highs=nodes(x).map(n=>n.interval[1]);
  assert.equal(x.max,Math.max(...highs));
 }
});
test('the four overlapping relations are exactly overlap; with the two disjoint ones they cover every pair',()=>{
 for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)for(let c=0;c<=6;c++)for(let d=c;d<=6;d++){
  const i=[a,b],j=[c,d];
  const rel={contains:a<=c&&d<=b,contained:c<=a&&b<=d,partialFirst:a<c&&c<=b&&b<d,partialSecond:c<a&&a<=d&&d<b,left:b<c,right:d<a};
  const over=rel.contains||rel.contained||rel.partialFirst||rel.partialSecond;
  assert.equal(over,overlaps(i,j));
  const count=Object.values(rel).filter(Boolean).length;
  if(a===c&&b===d)assert.equal(count,2);else assert.equal(count,1,JSON.stringify({i,j}));
 }
});
test('INTERVAL-SEARCH case 3: whenever it goes left while an overlap exists, the left subtree has one',()=>{
 const tree=intervalTree(intervals);
 for(let lo=0;lo<=33;lo++)for(let hi=lo;hi<=33;hi++){
  const q=[lo,hi];
  if(!intervals.some(x=>overlaps(x,q)))continue;
  let x=tree;
  while(x&&!overlaps(x.interval,q)){
   if(x.left&&x.left.max>=lo){assert.ok(nodes(x.left).some(n=>overlaps(n.interval,q)));x=x.left}
   else{assert.ok(!x.left||nodes(x.left).every(n=>!overlaps(n.interval,q)));x=x.right}
  }
  assert.ok(x);
 }
});
test('page states the framing, bracket notation and the search argument',()=>{
 const html=readFileSync(new URL('../site/visualizations/augmented-trees.html',import.meta.url),'utf8');
 assert.match(html,/raw material/);
 assert.match(html,/any balanced binary search tree/);
 assert.match(html,/x\.size/);
 assert.match(html,/log means base 2/);
 assert.match(html,/size\[left\[x\]\] \+ 1/);
 assert.match(html,/size\[left\[p\[y\]\]\] \+ 1/);
 assert.match(html,/Theorem 14\.1/);
 assert.match(html,/int\[x\]/);assert.match(html,/low\(i\)/);assert.match(html,/high\(i\)/);
 assert.match(html,/3 alternatives/);
 assert.ok(html.indexOf('id="relations"')>=0&&html.indexOf('id="relations"')<html.indexOf('id="interval-tree"'));
 assert.match(html,/not because the right subtree cannot/);
 for(const id of ['rank','rank-value','rank-key','order-tree','order-output','order-steps','low','high','search','interval-tree','interval-output','interval-steps'])assert.match(html,new RegExp(`id="${id}"`));
});
