import test from 'node:test';import assert from 'node:assert/strict';
import {insert as rbInsert,contains as rbContains,verify as rbVerify} from '../site/visualizations/red-black-engine.js';
import {insert as ttInsert,contains as ttContains,validateTree} from '../site/visualizations/two-three-tree-engine.js';
import {redBlackDelete,twoThreeDelete} from '../site/visualizations/balanced-deletion-engine.js';
import {SCENARIOS} from '../site/visualizations/balanced-deletion-scenarios.js';
import {readFileSync} from 'node:fs';
function checkParents(root){if(!root)return;assert.equal(root.parent,null);const walk=(n,parent)=>{if(!n)return;assert.strictEqual(n.parent,parent);walk(n.left,n);walk(n.right,n)};walk(root,null)}
test('RB delete root, leaf, one child, two children, absent key and all keys',()=>{
 let r=null;for(const k of [20,10,30,5,15,25,35,1,7,13,17])r=rbInsert(r,k).root;
 for(const k of [7,20,5,30,10,25,35,13,17,1,15]){const res=redBlackDelete(r,k);r=res.root;assert.equal(res.removed,true);assert.equal(rbVerify(r).valid,true);checkParents(r);assert.equal(rbContains(r,k),false);}
 assert.equal(r,null);const missing=redBlackDelete(r,99);assert.equal(missing.removed,false);
});
test('2-3 delete underflows, sibling borrow, merge and root contraction',()=>{
 let t=null;const values=[8,4,12,2,6,10,14,1,3,5,7,9,11,13,15];for(const k of values)t=ttInsert(t,k).tree;
 for(const k of [4,2,12,14,8,6,1,3,5,7,9,10,11,13,15]){const res=twoThreeDelete(t,k);t=res.tree;assert.equal(res.removed,true);assert.equal(validateTree(t).valid,true);assert.equal(ttContains(t,k),false);}
 assert.equal(t,null);assert.equal(twoThreeDelete(null,1).removed,false);
});
test('both structures match independent Set oracle after random mixed operations',()=>{
 let state=123456789;const rnd=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state};
 for(let trial=0;trial<8;trial++){
  let rb=null,tt=null;const expected=new Set();
  for(let step=0;step<130;step++){
   const key=(rnd()%75)-35,op=rnd()%4;
   if(op===0){rb=redBlackDelete(rb,key).root;tt=twoThreeDelete(tt,key).tree;expected.delete(key);}
   else{rb=rbInsert(rb,key).root;tt=ttInsert(tt,key).tree;expected.add(key);}
   assert.equal(rbVerify(rb).valid,true,'RB trial '+trial+' step '+step);
   assert.equal(validateTree(tt).valid,true,'2–3 trial '+trial+' step '+step);
   assert.equal(rbVerify(rb).size,expected.size);
   assert.equal(validateTree(tt).count,expected.size);
   checkParents(rb);
   for(const k of expected){assert.equal(rbContains(rb,k),true);assert.equal(ttContains(tt,k),true);}
  }
 }
});
test('invalid deletion keys rejected',()=>{assert.throws(()=>redBlackDelete(null,1.5));assert.throws(()=>twoThreeDelete(null,1.5));});

// Named scenarios and step snapshots (balanced-deletion-scenarios.js, `steps` on each deletion result).
const inorderRB=n=>n?[...inorderRB(n.left),n.key,...inorderRB(n.right)]:[];
const inorderTT=n=>{if(!n)return [];if(!n.children.length)return [...n.keys];const out=[];n.children.forEach((c,i)=>{out.push(...inorderTT(c));if(i<n.keys.length)out.push(n.keys[i]);});return out;};
const snapRB=n=>n?{key:n.key,color:n.color,left:snapRB(n.left),right:snapRB(n.right)}:null;
const snapTT=n=>n?{keys:[...n.keys],children:n.children.map(snapTT)}:null;
const findRB=(n,k)=>!n?null:n.key===k?n:findRB(k<n.key?n.left:n.right,k);
function play(kind,sc){
 let t=null;for(const k of sc.keys)t=kind==='rb'?rbInsert(t,k).root:ttInsert(t,k).tree;
 const expected=new Set(sc.keys),events=[];
 for(const d of sc.deletions){
  assert.ok(expected.has(d),`${kind}/${sc.id}: ${d} is in the tree`);
  const r=kind==='rb'?redBlackDelete(t,d):twoThreeDelete(t,d);t=kind==='rb'?r.root:r.tree;expected.delete(d);events.push(...r.events);
  const sorted=[...expected].sort((a,b)=>a-b);
  assert.ok(r.steps.length>=2,'a removal state and a completed state');
  if(kind==='rb')r.steps.forEach((s,i)=>{if(s.event.startsWith('Colour '))assert.ok(r.steps[i-1].extraBlack?.redAndBlack,'the state before an absorbing recolour marks the red-and-black node');});
  r.steps.forEach((s,i)=>{
   assert.equal(s.completed,i===r.steps.length-1,'only the last state is completed');
   assert.deepEqual(kind==='rb'?inorderRB(s.tree):inorderTT(s.tree),sorted,`${kind}/${sc.id} delete ${d}, state ${i}: search order and key set`);
   if(kind==='rb'&&s.extraBlack){
    if(s.extraBlack.key!==undefined)assert.equal(findRB(s.tree,s.extraBlack.key)?.color,s.extraBlack.redAndBlack?'R':'B','the extra black sits on a black node, or on a red node marked red-and-black');
    else assert.equal(findRB(s.tree,s.extraBlack.nilChildOf)?.[s.extraBlack.side],null,'the extra black sits on a NIL child');
   }
  });
  assert.deepEqual(r.steps.at(-1).tree,kind==='rb'?snapRB(t):snapTT(t),'the last state is the returned tree');
 }
 return events.join('|');
}
test('every named scenario triggers the repair cases it lists, with ordered intermediate states',()=>{
 for(const kind of ['rb','tt']){
  const ids=SCENARIOS[kind].map(s=>s.id);assert.equal(ids[0],'default');assert.equal(new Set(ids).size,ids.length);
  assert.ok(SCENARIOS[kind].filter(s=>s.deletions.length).length>=3,'a default and at least two practice scenarios');
  for(const sc of SCENARIOS[kind]){
   assert.equal(new Set(sc.keys).size,sc.keys.length);
   const text=play(kind,sc);
   for(const e of sc.shows)assert.ok(text.includes(e),`${kind}/${sc.id} shows "${e}"`);
  }
 }
});
test('the scenarios separate left-side and mirrored red-black fix-ups, and borrow from merge',()=>{
 const by=(kind,id)=>play(kind,SCENARIOS[kind].find(s=>s.id===id));
 const left=by('rb','default'),mirror=by('rb','mirror');
 for(const c of [1,2,3,4]){assert.match(left,new RegExp(`(^|\\|)Delete fixup ${c}`));assert.match(mirror,new RegExp(`Mirror delete fixup ${c}`));}
 assert.doesNotMatch(left,/Mirror/);assert.doesNotMatch(mirror,/(^|\|)Delete fixup/);
 const cascade=by('tt','default'),borrow=by('tt','borrow');
 assert.equal((cascade.match(/Merge/g)||[]).length,2);assert.match(cascade,/Contract empty root/);assert.doesNotMatch(cascade,/Borrow/);
 assert.match(borrow,/Borrow from left/);assert.match(borrow,/Borrow from right/);assert.doesNotMatch(borrow,/Merge|Contract/);
});
test('defaults are labelled original and the page loads the scenarios',()=>{
 for(const kind of ['rb','tt'])assert.match(SCENARIOS[kind][0].provenance,/^Original (2–3-tree deletion )?example/);
 const html=readFileSync(new URL('../site/visualizations/balanced-deletion.html',import.meta.url),'utf8');
 assert.match(html,/from'\.\/balanced-deletion-scenarios\.js'/);
 assert.match(html,/>Reset to default example</);
 assert.match(html,/intermediate state/);
 assert.match(html,/href="\.\/red-black-tree\.html"/);assert.match(html,/href="\.\/two-three-tree\.html"/);
 for(const page of ['red-black-tree','two-three-tree'])assert.match(readFileSync(new URL(`../site/visualizations/${page}.html`,import.meta.url),'utf8'),/href="\.\/balanced-deletion\.html"/);
});
