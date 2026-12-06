/** Named deletion scenarios for balanced-deletion.html. Every tree and key sequence is this site's own.
 * Defaults are original examples; practice scenarios isolate one case each.
 * The 2–3 scenarios run on the leaf-oriented engine (two-three-engine.js, discard).
 * `shows` lists the repair events a scenario's deletions must produce (checked in test/balanced-deletion.test.js). */
export const TEXTBOOK={
 tt:'Leaf-oriented 2–3 tree deletion (discard); CLRS 3e Chapter 18 treats the related B-trees',
 rb:'CLRS 3e Chapter 13, RB-DELETE'
};
export const SCENARIOS={
 tt:[
  {id:'default',label:'Default (original): the infringement climbs to the root',keys:[70,90,50,80,95,20,65,85],deletions:[50],
   provenance:'Original example: every internal node is a 2-node, the worst case for deletion. Removing a leaf leaves its parent with one child; two merges carry the infringement up, and the root, left with a single child, is removed.',
   shows:['Remove the leaf 50','Merge with right sibling','Remove the root']},
  {id:'borrow',label:'Practice: borrow from a sibling',keys:[55,15,95,60,80,75,90,20],deletions:[75,55],
   provenance:'Original practice: each deletion leaves a parent with one child next to a sibling with three, so one child moves over and the repair stops at once.',
   shows:['Borrow from left sibling','Borrow from right sibling']},
  {id:'merge',label:'Practice: merge, keep the left node',keys:[90,65,85,30,55,20],deletions:[55],
   provenance:'Original practice: the parent with one child sits next to a left sibling with two, so the two merge into the left node and the grandparent still has two children.',
   shows:['Merge with left sibling']},
  {id:'mixed',label:'Free practice: mixed keys',keys:[80,40,120,20,60,100,140,10,30,50,70,90,110,130,150],deletions:[],provenance:'Original free-practice tree. Choose any key to delete.',shows:[]},
  {id:'ascending',label:'Free practice: ascending even keys',keys:[2,4,6,8,10,12,14,16,18],deletions:[],provenance:'Original free-practice tree built from ascending insertions. Choose any key to delete.',shows:[]}
 ],
 rb:[
  {id:'default',label:'Default (original): fix-up cases 1–4',keys:[85,50,15,10,75,95,55],deletions:[15,10,50],
   provenance:'Original example in the style of the red-black deletion in CLRS Chapter 13: the left-side fix-up cases 1, 3 and 4, then case 2.',
   shows:['Delete fixup 1','Delete fixup 2','Delete fixup 3','Delete fixup 4']},
  {id:'mirror',label:'Practice: mirrored fix-up cases',keys:[95,65,70,45,25,10,85,75,90,35,15],deletions:[65,35,45],
   provenance:'Original practice: the extra black sits in a right child, so every case runs mirrored.',
   shows:['Mirror delete fixup 1','Mirror delete fixup 2','Mirror delete fixup 3','Mirror delete fixup 4']},
  {id:'simple',label:'Practice: successor transplant, no fix-up',keys:[30,50,10,65,60,85,25,5],deletions:[10,85],
   provenance:'Original practice: a node with two children is replaced by its successor, then a red leaf is removed; neither deletion needs a fix-up.',
   shows:['Transplant inorder successor','no balancing rotation']},
  {id:'mixed',label:'Free practice: mixed keys',keys:[20,10,30,5,15,25,35,1,7,13,17],deletions:[],provenance:'Original free-practice tree. Choose any key to delete.',shows:[]},
  {id:'ascending',label:'Free practice: ascending even keys',keys:[2,4,6,8,10,12,14,16,18],deletions:[],provenance:'Original free-practice tree built from ascending insertions. Choose any key to delete.',shows:[]}
 ]
};
