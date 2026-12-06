/**
 * Original red-black deletion demonstration (RB-DELETE and its fix-up cases) for balanced-deletion.html.
 * The red-black insert engine uses strict distinct keys and black implicit NILs.
 * redBlackDelete mutates existing nodes and returns an invariant-checked root.
 * Each result also carries `steps`: snapshots after the removal and after every repair step. Every step except the
 * last is intermediate (the invariants may not hold yet); the last is the completed tree.
 * Textbook: CLRS 3e Chapter 13. The 2–3 deletion on the same page is discard in two-three-engine.js.
 */
import {contains as rbContains,verify as verifyRB} from './red-black-engine.js';
const color=n=>n?.color||'B';
const ser2=n=>n?{key:n.key,color:n.color,left:ser2(n.left),right:ser2(n.right)}:null;
export function redBlackDelete(tree,key){
 if(!Number.isSafeInteger(key))throw new RangeError('Use a safe integer');
 if(!rbContains(tree,key))return {root:tree,removed:false,events:['Missing key; tree unchanged']};
 const events=[],N={color:'B',isNil:true,left:null,right:null,parent:null};N.left=N;N.right=N;let root=tree;
 const steps=[];let logged=0;
 const ser=n=>n===N?null:{key:n.key,color:n.color,left:ser(n.left),right:ser(n.right)};
 const since=()=>{const t=events.slice(logged).join('; ');logged=events.length;return t;};
 const marker=x=>x===root?null:x!==N?(x.color==='R'?{key:x.key,redAndBlack:true}:{key:x.key}):{nilChildOf:x.parent.key,side:x===x.parent.left?'left':'right'};
 const snap=(event,extraBlack=null)=>steps.push({event,tree:ser(root),extraBlack,completed:false});
 function attach(n){if(!n)return N;n.left=attach(n.left);if(n.left!==N)n.left.parent=n;n.right=attach(n.right);if(n.right!==N)n.right.parent=n;return n;}
 root=attach(root);root.parent=N;
 const leftRotate=x=>{let y=x.right;x.right=y.left;if(y.left!==N)y.left.parent=x;y.parent=x.parent;if(x.parent===N)root=y;else if(x===x.parent.left)x.parent.left=y;else x.parent.right=y;y.left=x;x.parent=y;events.push('Rotate left around '+x.key)};
 const rightRotate=x=>{let y=x.left;x.left=y.right;if(y.right!==N)y.right.parent=x;y.parent=x.parent;if(x.parent===N)root=y;else if(x===x.parent.left)x.parent.left=y;else x.parent.right=y;y.right=x;x.parent=y;events.push('Rotate right around '+x.key)};
 const transplant=(u,v)=>{if(u.parent===N)root=v;else if(u===u.parent.left)u.parent.left=v;else u.parent.right=v;v.parent=u.parent;};
 const min=x=>{while(x.left!==N)x=x.left;return x};
 let z=root;while(z!==N&&z.key!==key)z=key<z.key?z.left:z.right;
 let y=z,orig=y.color,x;const shape=z.left===N&&z.right===N?'a leaf':z.left===N||z.right===N?'one child':'two children';
 if(z.left===N){x=z.right;transplant(z,z.right);}
 else if(z.right===N){x=z.left;transplant(z,z.left);}
 else {y=min(z.right);orig=y.color;x=y.right;if(y.parent===z)x.parent=y;else{transplant(y,y.right);y.right=z.right;y.right.parent=y;}transplant(z,y);y.left=z.left;y.left.parent=y;y.color=z.color;events.push('Transplant inorder successor '+y.key+' to replace '+key);}
 const removal=shape==='two children'?since():'Remove '+key+(shape==='a leaf'?' (a leaf)':' (its one child moves up)');
 snap(removal+(orig==='B'&&marker(x)?(marker(x).redAndBlack?'; a black node left, and the red node that moved up now carries the extra black':'; a black node left, so an extra black must be pushed up or absorbed'):''),orig==='B'?marker(x):null);
 if(orig==='B'){
  while(x!==root&&color(x)==='B'){
   if(x===x.parent.left){
    let w=x.parent.right;
    if(color(w)==='R'){w.color='B';x.parent.color='R';leftRotate(x.parent);w=x.parent.right;events.push('Delete fixup 1: red sibling');snap(since(),marker(x));}
    if(color(w.left)==='B'&&color(w.right)==='B'){if(w!==N)w.color='R';events.push('Delete fixup 2: two black sibling children');x=x.parent;snap(since(),marker(x));}
    else {if(color(w.right)==='B'){if(w.left!==N)w.left.color='B';w.color='R';rightRotate(w);w=x.parent.right;events.push('Delete fixup 3: near red child');snap(since(),marker(x));}
     w.color=x.parent.color;x.parent.color='B';if(w.right!==N)w.right.color='B';leftRotate(x.parent);events.push('Delete fixup 4: far red child');x=root;snap(since(),marker(x));}
   } else {
    let w=x.parent.left;
    if(color(w)==='R'){w.color='B';x.parent.color='R';rightRotate(x.parent);w=x.parent.left;events.push('Mirror delete fixup 1: red sibling');snap(since(),marker(x));}
    if(color(w.right)==='B'&&color(w.left)==='B'){if(w!==N)w.color='R';events.push('Mirror delete fixup 2: two black sibling children');x=x.parent;snap(since(),marker(x));}
    else {if(color(w.left)==='B'){if(w.right!==N)w.right.color='B';w.color='R';leftRotate(w);w=x.parent.left;events.push('Mirror delete fixup 3: near red child');snap(since(),marker(x));}
     w.color=x.parent.color;x.parent.color='B';if(w.left!==N)w.left.color='B';rightRotate(x.parent);events.push('Mirror delete fixup 4: far red child');x=root;snap(since(),marker(x));}
   }
  }
  if(x!==N&&x.color==='R'){x.color='B';snap('Colour '+x.key+' black to absorb the extra black');}
  x.color='B';
 }
 if(root===N)root=null;else{root.parent=null;function detach(node){if(!node||node===N)return null;node.left=detach(node.left);if(node.left)node.left.parent=node;node.right=detach(node.right);if(node.right)node.right.parent=node;return node;}root=detach(root);root.color='B';}
 const valid=verifyRB(root);if(!valid.valid)throw new Error('RB delete invariant violated: '+valid.reason);
 if(!events.length)events.push('Removed key '+key+' with no balancing rotation required');
 steps.push({event:'Completed tree: all red-black invariants hold',tree:ser2(root),extraBlack:null,completed:true});
 return {root,removed:true,events,steps};
}
