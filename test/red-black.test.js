import test from 'node:test';
import assert from 'node:assert/strict';
import {insert,contains,snapshot,verify,build} from '../site/visualizations/red-black-engine.js';
import {readFileSync} from 'node:fs';
test('ascending 100 insertions maintain all red-black properties and height',()=>{
 const seq=Array.from({length:100},(_,i)=>i+1);
 const r=build(seq),check=verify(r.root);
 assert.equal(check.valid,true);assert.equal(check.size,100);
 assert.ok(check.height<=2*Math.log2(101));
 for(const k of seq)assert.ok(contains(r.root,k));
});
test('known rotation: inserting 1,2,3 makes 2 black root',()=>{
 const r=build([1,2,3]);
 assert.equal(r.root.key,2);assert.equal(r.root.color,'B');
 assert.equal(r.root.left.key,1);assert.equal(r.root.right.key,3);
 assert.equal(verify(r.root).valid,true);
 assert.ok(r.states[3].events.some(s=>s.includes('Rotate left')));
});
test('red uncle triggers recoloring',()=>{
 const r=build([10,5,15,1]);
 assert.equal(verify(r.root).valid,true);
 assert.ok(r.states[4].events.some(s=>s.includes('red uncle')));
});
test('descending, zigzag and negative keys remain valid',()=>{
 const cases=[[10,9,8,7,6,5,4,3,2,1],[20,10,30,5,15,25,35,1,7,13,17],[-5,-10,-7,0,12,-20]];
 for(const seq of cases){
  const r=build(seq);assert.equal(verify(r.root).valid,true);
  seq.forEach(key=>assert.ok(contains(r.root,key)));
 }
});
test('duplicate insertion leaves original tree unchanged',()=>{
 const original=build([3,1,5]).root,r=insert(original,1);
 assert.equal(r.added,false);assert.strictEqual(r.root,original);
 assert.equal(verify(r.root).size,3);
});
test('invalid key rejected',()=>assert.throws(()=>insert(null,2.5)));

function lcg(seed){let s=seed>>>0;return ()=>(s=(Math.imul(s,1664525)+1013904223)>>>0);}
function randomSequences(){
 const out=[];
 for(let seed=1;seed<=40;seed++){const next=lcg(seed),seen=new Set(),seq=[];
  while(seq.length<60){const k=next()%500;if(!seen.has(k)){seen.add(k);seq.push(k)}}
  out.push(seq);
 }
 return out;
}
test('each insertion performs at most two rotations, and case 2 always leads into case 3',()=>{
 let sawTwo=false;
 for(const seq of randomSequences()){
  const r=build(seq);
  for(const s of r.states.slice(1)){
   const rotations=s.events.filter(e=>e.startsWith('Rotate')).length;
   assert.ok(rotations<=2);
   if(rotations===2)sawTwo=true;
   const i2=s.events.findIndex(e=>/case 2:/i.test(e));
   if(i2>=0)assert.ok(s.events.slice(i2+1).some(e=>/case 3:/i.test(e)));
   const i3=s.events.findIndex(e=>/case 3:/i.test(e));
   if(i3>=0)assert.ok(!s.events.slice(i3+1).some(e=>/case [123]:/i.test(e)),'case 3 ends the loop');
  }
 }
 assert.ok(sawTwo,'some insertion should need two rotations');
});
test('case 1 recolors without rotating and the infringement climbs',()=>{
 const r=build([10,5,15,1]),ev=r.states[4].events;
 assert.ok(ev.some(e=>e.includes('red uncle')&&e.includes('climbs')));
 assert.equal(ev.filter(e=>e.startsWith('Rotate')).length,0);
 assert.ok(r.states[2].events.length>=1);
});
test('Lemma 13.1 in the form n >= 2^ceil(h/2) - 1, and h <= 2 log(n+1)',()=>{
 for(const seq of randomSequences()){
  const r=build(seq);
  for(const s of r.states){
   const v=verify(s.tree);
   assert.ok(v.size>=2**Math.ceil(v.height/2)-1);
   assert.ok(v.height<=2*Math.log2(v.size+1)+1e-9);
  }
 }
});
test('bh excludes the node itself and counts the NIL leaf',()=>{
 const r=build([1,2,3]);
 // root 2 is black with two red children: bh(root) counts only the black NIL leaves below.
 assert.equal(verify(r.root).blackHeight-1,1);
 assert.equal(verify(null).blackHeight-1,0);
});
test('counting vertices, the longest root-to-leaf path is at most twice the shortest',()=>{
 function depths(n){if(!n)return [1];return [...depths(n.left),...depths(n.right)].map(d=>d+1)}
 for(const seq of randomSequences()){
  const d=depths(build(seq).root);
  assert.ok(Math.max(...d)<=2*Math.min(...d));
 }
});
test('page develops fields, counting, Lemma 13.1, rotations, then insertion, and points to balanced deletion',()=>{
 const html=readFileSync(new URL('../site/visualizations/red-black-tree.html',import.meta.url),'utf8');
 const at=s=>{const i=html.indexOf(s);assert.ok(i>=0,s);return i};
 assert.ok(at('id="notation"')<at('id="fields"'));
 assert.ok(at('id="fields"')<at('id="proof"'));
 assert.ok(at('id="proof"')<at('id="rotations"'));
 assert.ok(at('id="rotations"')<at('id="insert"'));
 assert.ok(at('id="insert"')<at('id="deletion"'));
 assert.match(html,/log means base 2/);
 assert.match(html,/x\.color, x\.key, x\.left, x\.right and x\.p/);
 assert.match(html,/T\.nil/);
 assert.match(html,/2<sup>&lceil;h\/2&rceil;<\/sup> &minus; 1 internal nodes/);
 assert.match(html,/&alpha;, x, &beta;, y, &gamma;/);
 assert.match(html,/infringement/);
 assert.match(html,/maximum number of rotations/);
 const del=html.slice(at('id="deletion"'));
 assert.ok(del.indexOf('href="./balanced-deletion.html"')<del.indexOf('Section 13.4'));
 for(const id of ['preset','prev','next','all','reset','custom','add','state','tree','counts','events'])assert.match(html,new RegExp(`id="${id}"`));
});
