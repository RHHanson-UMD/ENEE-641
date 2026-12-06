// Leaf-oriented 2–3 tree: search and insert (absorb, split, new root) in site/visualizations/two-three-engine.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build,insert,search,contains,validate,keysOf,isLeaf} from '../site/visualizations/two-three-engine.js';

// Independent invariant check: 2–3 children, equal leaf depth, sorted leaves, L/M/R = subtree maxima, key set.
function checkTree(tree,expected){
 const keys=[],depths=new Set();
 const walk=(n,d)=>{
  if(n.children===undefined){keys.push(n.key);depths.add(d);return n.key;}
  assert.ok(n.children.length===2||n.children.length===3,'2 or 3 children');
  const m=n.children.map(c=>walk(c,d+1));
  assert.equal(n.L,m[0],'L is the left subtree maximum');
  assert.equal(n.M,n.children.length===3?m[1]:null,'M is the middle subtree maximum, or null with 2 children');
  assert.equal(n.R,m[m.length-1],'R is the right subtree maximum');
  return Math.max(...m);
 };
 if(tree)walk(tree,0);
 assert.ok(depths.size<=1,'all leaves at one depth');
 for(let i=1;i<keys.length;i++)assert.ok(keys[i-1]<keys[i],'leaves increase left to right');
 assert.deepEqual(keys,[...expected].sort((a,b)=>a-b),'leaf keys equal the reference set');
 return {height:tree?[...depths][0]:null,count:keys.length};
}
const shape=n=>isLeaf(n)?n.key:n.children.map(shape);
const seeded=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed;};

test('random insertion sequences keep every invariant after each insert',()=>{
 const rnd=seeded(20261206);
 for(let trial=0;trial<40;trial++){
  let tree=null;const ref=new Set();
  for(let step=0;step<120;step++){
   const key=rnd()%400-150;tree=insert(tree,key).tree;ref.add(key);
   const c=checkTree(tree,ref);
   assert.equal(validate(tree).valid,true);assert.equal(validate(tree).height,c.height);
   assert.ok(3**c.height>=c.count&&2**c.height<=c.count,'log3 n ≤ h ≤ log2 n');
  }
  for(const k of ref)assert.equal(contains(tree,k),true);
 }
});

test('ascending and descending inputs stay balanced and searchable',()=>{
 for(const seq of [Array.from({length:100},(_,i)=>i+1),Array.from({length:60},(_,i)=>600-10*i)]){
  const {tree}=build(seq);const c=checkTree(tree,new Set(seq));
  assert.ok(c.height<=Math.log2(seq.length));
  for(const k of seq)assert.equal(search(tree,k).found,true);
 }
});

test('search reaches the smallest leaf at least a, or the maximum when a exceeds every key',()=>{
 const {tree}=build([40,10,70,25,55,85]);
 const r=search(tree,30);
 assert.equal(r.found,false);assert.equal(r.leaf,40);assert.equal(r.depth,validate(tree).height);
 assert.deepEqual(r.maxima[0],[tree.L,tree.M,tree.R]);
 assert.equal(search(tree,55).found,true);
 assert.equal(search(tree,99).leaf,85);
 assert.equal(search(tree,-5).leaf,10);
});

test('the first keys: a single leaf, then a new root above two leaves',()=>{
 let r=insert(null,30);assert.deepEqual(r.tree,{key:30});assert.equal(validate(r.tree).height,0);
 r=insert(r.tree,12);assert.deepEqual(shape(r.tree),[12,30]);assert.match(r.events[0],/^absorb\(12, 30\).*new root/);
 r=insert(insert(null,30).tree,44);assert.deepEqual(shape(r.tree),[30,44]);assert.match(r.events[0],/right sibling of the maximum leaf 30/);
});

test('absorb(a, b) makes a the left sibling of b; a key above the maximum goes right of the maximum leaf',()=>{
 const {tree}=build([20,60]);
 let r=insert(tree,45);
 assert.deepEqual(shape(r.tree),[20,45,60]);assert.equal(r.tree.M,45);
 assert.match(r.events[0],/^absorb\(45, 60\): 45 becomes the left sibling of 60/);
 r=insert(build([20,60]).tree,75);
 assert.deepEqual(shape(r.tree),[20,60,75]);assert.equal(r.tree.R,75);
 assert.match(r.events[0],/right sibling of the maximum leaf 60/);
 assert.equal(r.steps.length,1);assert.equal(r.steps[0].completed,true);
});

test('a fourth child splits off a left-parent with the two leftmost children; at the root a new root is made',()=>{
 const r=insert(build([20,45,60]).tree,33);
 assert.deepEqual(shape(r.tree),[[20,33],[45,60]]);
 assert.deepEqual([r.tree.L,r.tree.M,r.tree.R],[33,null,60]);
 assert.equal(r.steps.length,2);
 assert.equal(r.steps[0].infringement,true);assert.equal(r.steps[0].tree.infringement,true);assert.equal(r.steps[0].tree.children.length,4);
 assert.match(r.steps[1].event,/^Split: a new left-parent takes the two leftmost children.*new root/);
 assert.equal(r.steps[1].completed,true);
});

test('in a tree of 3-nodes the infringement climbs one level per split and the height grows by one',()=>{
 const base=[15,35,80,25,65,90,5,95,45];
 const before=build(base).tree;
 assert.deepEqual(shape(before),[[5,15,25],[35,45,65],[80,90,95]]);
 const r=insert(before,70);
 assert.equal(validate(r.tree).height,3);
 assert.deepEqual(r.steps.map(s=>s.infringement),[true,true,false]);
 const depthOfFlag=t=>{let found=null;const w=(n,d)=>{if(n.infringement)found=d;n.children?.forEach(c=>w(c,d+1));};w(t,0);return found;};
 assert.deepEqual(r.steps.slice(0,2).map(s=>depthOfFlag(s.tree)),[1,0]);
 for(const s of r.steps)assert.deepEqual(keysOf(s.tree),[...base,70].sort((a,b)=>a-b));
 assert.match(r.events.at(-1),/height grows by one/);
});

test('a split below the root is absorbed by the grandparent, which stays legal',()=>{
 const r=insert(build([15,35,80,25,65]).tree,90);
 assert.deepEqual(shape(r.tree),[[15,25],[35,65],[80,90]]);
 assert.match(r.events[1],/^Split: .*absorb\(left-parent, split node\).*legal/);
});

test('duplicates leave the tree unchanged and invalid keys are rejected',()=>{
 const old=build([5,9,14]).tree,r=insert(old,9);
 assert.equal(r.added,false);assert.strictEqual(r.tree,old);assert.equal(validate(r.tree).count,3);
 assert.throws(()=>insert(null,1.5));assert.throws(()=>search(null,Number.NaN));
});

test('the page uses the shared engine and view and names the variant',()=>{
 const html=readFileSync(new URL('../site/visualizations/two-three-tree.html',import.meta.url),'utf8');
 assert.match(html,/from '\.\/two-three-engine\.js'/);
 assert.match(html,/from '\.\/two-three-view\.js'/);
 assert.match(html,/leaf-oriented 2–3 tree/);
 assert.match(html,/id="proof"/);
 assert.match(html,/infringement/);
});
