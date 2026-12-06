/** Named deletion scenarios for balanced-deletion.html. Every tree and key sequence is this site's own.
 * Defaults are original examples in the style of the lecture deletions; practice scenarios isolate one case each.
 * `shows` lists the repair events a scenario's deletions must produce (checked in test/balanced-deletion.test.js). */
export const LECTURE={
 rb:'ENEE 641 instructor slides, Chapter 13 (lecture of September 29, 2026), red-black deletion',
 tt:'ENEE 641 instructor slides, Chapter 18 (lecture of October 1, 2026), 2–3-tree deletion (the Delete(4) demonstration)'
};
export const SCENARIOS={
 rb:[
  {id:'default',label:'Default (original): fix-up cases 1–4',keys:[85,50,15,10,75,95,55],deletions:[15,10,50],
   provenance:'Original example in the style of the red-black deletion in the Chapter 13 lecture: the left-side fix-up cases 1, 3 and 4, then case 2.',
   shows:['Delete fixup 1','Delete fixup 2','Delete fixup 3','Delete fixup 4']},
  {id:'mirror',label:'Practice: mirrored fix-up cases',keys:[95,65,70,45,25,10,85,75,90,35,15],deletions:[65,35,45],
   provenance:'Original practice: the extra black sits in a right child, so every case runs mirrored.',
   shows:['Mirror delete fixup 1','Mirror delete fixup 2','Mirror delete fixup 3','Mirror delete fixup 4']},
  {id:'simple',label:'Practice: successor transplant, no fix-up',keys:[30,50,10,65,60,85,25,5],deletions:[10,85],
   provenance:'Original practice: a node with two children is replaced by its successor, then a red leaf is removed; neither deletion needs a fix-up.',
   shows:['Transplant inorder successor','no balancing rotation']},
  {id:'mixed',label:'Free practice: mixed keys',keys:[20,10,30,5,15,25,35,1,7,13,17],deletions:[],provenance:'Original free-practice tree. Choose any key to delete.',shows:[]},
  {id:'ascending',label:'Free practice: ascending even keys',keys:[2,4,6,8,10,12,14,16,18],deletions:[],provenance:'Original free-practice tree built from ascending insertions. Choose any key to delete.',shows:[]}
 ],
 tt:[
  {id:'default',label:'Default (original): cascading merge',keys:[25,75,20,65,35,45,50],deletions:[50],
   provenance:'Original example in the style of the Delete(4) demonstration in the Chapter 18 lecture: a leaf empties, two merges cascade upward and the root contracts.',
   shows:['Remove 50 from leaf','Merge right sibling into deficient node','Merge deficient node into left sibling','Contract empty root']},
  {id:'borrow',label:'Practice: borrow from a sibling',keys:[5,55,85,35,90,45,10],deletions:[45,35],
   provenance:'Original practice: each deletion empties a leaf whose sibling has two keys, so a key rotates through the parent instead of merging.',
   shows:['Borrow from left sibling','Borrow from right sibling']},
  {id:'internal',label:'Practice: internal key and predecessor',keys:[35,70,15,20,65,25,85,55,45],deletions:[70],
   provenance:'Original practice: an internal key is replaced by its predecessor, whose leaf then empties and merges.',
   shows:['Replace internal 70 by predecessor 65','Merge deficient node into left sibling']},
  {id:'mixed',label:'Free practice: mixed keys',keys:[8,4,12,2,6,10,14,1,3,5,7,9,11,13,15],deletions:[],provenance:'Original free-practice tree. Choose any key to delete.',shows:[]},
  {id:'ascending',label:'Free practice: ascending even keys',keys:[2,4,6,8,10,12,14,16,18],deletions:[],provenance:'Original free-practice tree built from ascending insertions. Choose any key to delete.',shows:[]}
 ]
};
