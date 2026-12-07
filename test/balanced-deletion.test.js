import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {insert as rbInsert,contains as rbContains,verify as rbVerify} from '../site/visualizations/red-black-engine.js';
import {build,insert as ttInsert,discard,contains as ttContains,validate,keysOf,isLeaf} from '../site/visualizations/two-three-engine.js';
import {redBlackDelete} from '../site/visualizations/balanced-deletion-engine.js';
import {SCENARIOS} from '../site/visualizations/balanced-deletion-scenarios.js';

// Independent invariant check for the leaf-oriented 2–3 tree (same rules as test/two-three-tree.test.js).
function checkTree(tree,expected){
 const keys=[],depths=new Set();
 const walk=(n,d)=>{
  if(n.children===undefined){keys.push(n.key);depths.add(d);return n.key;}
  assert.ok(n.children.length===2||n.children.length===3,'2 or 3 children');
  const m=n.children.map(c=>walk(c,d+1));
  assert.equal(n.L,m[0]);assert.equal(n.M,n.children.length===3?m[1]:null);assert.equal(n.R,m[m.length-1]);
  return Math.max(...m);
 };
 if(tree)walk(tree,0);
 assert.ok(depths.size<=1,'all leaves at one depth');
 assert.deepEqual(keys,[...expected].sort((a,b)=>a-b),'leaves sorted and equal to the reference set');
 return {height:tree?[...depths][0]:null};
}
const shape=n=>isLeaf(n)?n.key:n.children.map(shape);
const seeded=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed;};
const flagDepth=t=>{let found=null;const w=(n,d)=>{if(n.infringement)found=d;n.children?.forEach(c=>w(c,d+1));};w(t,0);return found;};

test('2–3 discard: random mixed operations keep every invariant and match a reference Set',()=>{
 const rnd=seeded(641);
 for(let trial=0;trial<30;trial++){
  let tree=null;const ref=new Set();
  for(let step=0;step<200;step++){
   const key=rnd()%90-20;
   if(rnd()%5<2&&ref.size>2){const r=discard(tree,key);tree=r.tree;if(ref.has(key)){assert.equal(r.removed,true);ref.delete(key);}}
   else{tree=ttInsert(tree,key).tree;ref.add(key);}
   checkTree(tree,ref);assert.equal(validate(tree).valid,true);
  }
  for(const k of ref)assert.equal(ttContains(tree,k),true);
 }
});

test('2–3 discard: delete down to two keys in several orders',()=>{
 const keys=[80,40,120,20,60,100,140,10,30,50,70,90,110,130,150],rnd=seeded(9);
 for(let trial=0;trial<10;trial++){
  let tree=build(keys).tree;const ref=new Set(keys),order=[...keys];
  for(let i=order.length-1;i>0;i--){const j=rnd()%(i+1);[order[i],order[j]]=[order[j],order[i]];}
  for(const k of order.slice(0,-2)){const r=discard(tree,k);tree=r.tree;ref.delete(k);assert.equal(r.removed,true);checkTree(tree,ref);}
  assert.equal(validate(tree).count,2);
 }
});

test('the set keeps at least two elements; a missing key leaves the tree unchanged',()=>{
 const two=build([35,70]).tree,r=discard(two,35);
 assert.equal(r.refused,true);assert.strictEqual(r.tree,two);assert.deepEqual(keysOf(r.tree),[35,70]);
 const three=build([35,70,90]).tree,m=discard(three,36);
 assert.equal(m.removed,false);assert.deepEqual(keysOf(m.tree),[35,70,90]);
 assert.throws(()=>discard(three,2.5));
});

test('removing a leaf whose parent keeps two children needs no repair',()=>{
 const r=discard(build([12,34,56]).tree,56);
 assert.deepEqual(shape(r.tree),[12,34]);assert.deepEqual([r.tree.L,r.tree.M,r.tree.R],[12,null,34]);
 assert.equal(r.steps.length,1);assert.equal(r.steps[0].completed,true);
});

test('borrow from the right sibling when it has three children, then stop',()=>{
 const t=build([10,20,30,40,50]).tree;assert.deepEqual(shape(t),[[10,20],[30,40,50]]);
 const r=discard(t,10);
 assert.deepEqual(shape(r.tree),[[20,30],[40,50]]);assert.deepEqual([r.tree.L,r.tree.R],[30,50]);
 assert.match(r.events[1],/^Borrow from right sibling/);assert.equal(r.steps.length,2);
});

test('borrow from the left sibling, with the maxima updated in place',()=>{
 const t=build([20,30,40,50,10]).tree;assert.deepEqual(shape(t),[[10,20,30],[40,50]]);
 const r=discard(t,50);
 assert.deepEqual(shape(r.tree),[[10,20],[30,40]]);assert.deepEqual([r.tree.L,r.tree.M,r.tree.R],[20,null,40]);
 assert.match(r.events[1],/^Borrow from left sibling/);
});

test('merge keeps the left node; a root left with one child is removed',()=>{
 let r=discard(build([10,20,30,40]).tree,10);
 assert.deepEqual(shape(r.tree),[20,30,40]);
 assert.match(r.events[1],/^Merge with right sibling/);assert.match(r.events[2],/^Remove the root/);assert.equal(validate(r.tree).height,1);
 r=discard(build([10,20,30,40]).tree,40);
 assert.deepEqual(shape(r.tree),[10,20,30]);
 assert.match(r.events[1],/^Merge with left sibling/);assert.match(r.events[2],/^Remove the root/);
});

test('in a tree of 2-nodes the infringement climbs to the root and the height drops by one',()=>{
 const sc=SCENARIOS.tt[0],t=build(sc.keys).tree;
 assert.equal(validate(t).height,3);assert.equal(validate(t).count,8);
 const r=discard(t,sc.deletions[0]);
 assert.equal(validate(r.tree).height,2);
 assert.deepEqual(r.steps.map(s=>flagDepth(s.tree)),[2,1,0,null]);
 assert.deepEqual(r.steps.map(s=>s.completed),[false,false,false,true]);
});

// Red-black deletion (CLRS RB-DELETE), kept beyond the core on the same page.
function checkParents(root){if(!root)return;assert.equal(root.parent,null);const walk=(n,parent)=>{if(!n)return;assert.strictEqual(n.parent,parent);walk(n.left,n);walk(n.right,n)};walk(root,null)}
test('RB delete root, leaf, one child, two children, absent key and all keys',()=>{
 let r=null;for(const k of [20,10,30,5,15,25,35,1,7,13,17])r=rbInsert(r,k).root;
 for(const k of [7,20,5,30,10,25,35,13,17,1,15]){const res=redBlackDelete(r,k);r=res.root;assert.equal(res.removed,true);assert.equal(rbVerify(r).valid,true);checkParents(r);assert.equal(rbContains(r,k),false);}
 assert.equal(r,null);const missing=redBlackDelete(r,99);assert.equal(missing.removed,false);
});
test('RB delete matches an independent Set oracle after random mixed operations',()=>{
 const rnd=seeded(123456789);
 for(let trial=0;trial<8;trial++){
  let rb=null;const expected=new Set();
  for(let step=0;step<130;step++){
   const key=(rnd()%75)-35,op=rnd()%4;
   if(op===0){rb=redBlackDelete(rb,key).root;expected.delete(key);}else{rb=rbInsert(rb,key).root;expected.add(key);}
   assert.equal(rbVerify(rb).valid,true);assert.equal(rbVerify(rb).size,expected.size);checkParents(rb);
   for(const k of expected)assert.equal(rbContains(rb,k),true);
  }
 }
});
test('invalid RB deletion keys rejected',()=>assert.throws(()=>redBlackDelete(null,1.5)));

// Named scenarios and step snapshots.
const inorderRB=n=>n?[...inorderRB(n.left),n.key,...inorderRB(n.right)]:[];
const snapRB=n=>n?{key:n.key,color:n.color,left:snapRB(n.left),right:snapRB(n.right)}:null;
const plain=n=>isLeaf(n)?{key:n.key}:{children:n.children.map(plain),L:n.L,M:n.M,R:n.R};
const findRB=(n,k)=>!n?null:n.key===k?n:findRB(k<n.key?n.left:n.right,k);
function play(kind,sc){
 let t=null;for(const k of sc.keys)t=kind==='rb'?rbInsert(t,k).root:ttInsert(t,k).tree;
 const expected=new Set(sc.keys),events=[];
 for(const d of sc.deletions){
  assert.ok(expected.has(d),`${kind}/${sc.id}: ${d} is in the tree`);
  const r=kind==='rb'?redBlackDelete(t,d):discard(t,d);t=kind==='rb'?r.root:r.tree;expected.delete(d);events.push(...r.events);
  const sorted=[...expected].sort((a,b)=>a-b);
  assert.ok(r.steps.length>=1);
  if(kind==='rb')r.steps.forEach((s,i)=>{if(s.event.startsWith('Colour '))assert.ok(r.steps[i-1].extraBlack?.redAndBlack,'the state before an absorbing recolour marks the red-and-black node');});
  r.steps.forEach((s,i)=>{
   assert.equal(s.completed,i===r.steps.length-1,'only the last state is completed');
   assert.deepEqual(kind==='rb'?inorderRB(s.tree):keysOf(s.tree),sorted,`${kind}/${sc.id} delete ${d}, state ${i}: key set and order`);
   if(kind==='tt')assert.equal(s.infringement,flagDepth(s.tree)!==null,'a flagged state marks exactly where the infringement is');
   if(kind==='rb'&&s.extraBlack){
    if(s.extraBlack.key!==undefined)assert.equal(findRB(s.tree,s.extraBlack.key)?.color,s.extraBlack.redAndBlack?'R':'B');
    else assert.equal(findRB(s.tree,s.extraBlack.nilChildOf)?.[s.extraBlack.side],null);
   }
  });
  if(kind==='tt')checkTree(r.steps.at(-1).tree,expected);
  const last=r.steps.at(-1).tree;
  assert.deepEqual(kind==='rb'?last:JSON.parse(JSON.stringify(last,(k,v)=>k==='changed'?undefined:v)),kind==='rb'?snapRB(t):plain(t),'the last state is the returned tree');
 }
 return events.join('|');
}
test('every named scenario triggers the repair cases it lists, with ordered intermediate states',()=>{
 for(const kind of ['tt','rb']){
  const ids=SCENARIOS[kind].map(s=>s.id);assert.equal(ids[0],'default');assert.equal(new Set(ids).size,ids.length);
  assert.ok(SCENARIOS[kind].filter(s=>s.deletions.length).length>=3,'a default and at least two practice scenarios');
  for(const sc of SCENARIOS[kind]){
   assert.equal(new Set(sc.keys).size,sc.keys.length);
   const text=play(kind,sc);
   for(const e of sc.shows)assert.ok(text.includes(e),`${kind}/${sc.id} shows "${e}"`);
  }
 }
});
test('the 2–3 scenarios separate borrow from merge, and the red-black ones left from mirrored cases',()=>{
 const by=(kind,id)=>play(kind,SCENARIOS[kind].find(s=>s.id===id)).split('|').map(e=>e.split(':')[0].replace(/ \d+\..*$/,''));
 assert.deepEqual(by('tt','default'),['Remove the leaf','Merge with right sibling','Merge with right sibling','Remove the root']);
 assert.deepEqual(by('tt','borrow'),['Remove the leaf','Borrow from left sibling','Remove the leaf','Borrow from right sibling']);
 assert.deepEqual(by('tt','merge'),['Remove the leaf','Merge with left sibling']);
 const left=play('rb',SCENARIOS.rb[0]),mirror=play('rb',SCENARIOS.rb.find(s=>s.id==='mirror'));
 for(const c of [1,2,3,4]){assert.match(left,new RegExp(`(^|\\|)Delete fixup ${c}`));assert.match(mirror,new RegExp(`Mirror delete fixup ${c}`));}
});
test('defaults are labelled original and the page loads the shared engine and scenarios',()=>{
 for(const kind of ['tt','rb'])assert.match(SCENARIOS[kind][0].provenance,/^Original example/);
 const html=readFileSync(new URL('../site/visualizations/balanced-deletion.html',import.meta.url),'utf8');
 assert.match(html,/from'\.\/two-three-engine\.js'/);
 assert.match(html,/from'\.\/two-three-view\.js'/);
 assert.match(html,/from'\.\/balanced-deletion-scenarios\.js'/);
 assert.match(html,/>Reset to default example</);
 assert.match(html,/intermediate state/);
 assert.match(html,/infringement/);
 assert.match(html,/href="\.\/red-black-tree\.html"/);assert.match(html,/href="\.\/two-three-tree\.html"/);
 for(const page of ['red-black-tree','two-three-tree'])assert.match(readFileSync(new URL(`../site/visualizations/${page}.html`,import.meta.url),'utf8'),/href="\.\/balanced-deletion\.html"/);
});
