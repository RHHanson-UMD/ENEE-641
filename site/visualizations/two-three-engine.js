/**
 * Leaf-oriented 2–3 tree, shared by two-three-tree.html (insert) and balanced-deletion.html (delete).
 * This is the layout of Aho, Hopcroft and Ullman: keys sit only at the leaves, increasing left to right.
 * Every internal node has 2 or 3 ordered children (left, middle, right; no middle when there are 2) and stores
 * L, M and R, the largest key in each child's subtree. M is null when there is no middle child. R is stored even
 * though search never reads it: a parent copies it as the maximum of the whole subtree.
 * All leaves have the same depth. Height counts edges, so a tree that is a single leaf has height 0.
 *
 * Data: a leaf is {key}; an internal node is {children:[...], L, M, R}; the empty tree is null.
 * insert (absorb) and discard mutate the tree in place and return the new root, plus `steps`: one snapshot after
 * each structural change. A snapshot flags the node that carries the infringement (4 children after an absorb,
 * 1 child after a removal) and the nodes the step changed. Only the last snapshot is a completed, legal tree.
 * L/M/R updates are not separate steps: the values in each snapshot are already current.
 * Original code; textbook context CLRS 3e Chapter 18 (B-trees), of which this is a leaf-oriented relative.
 */
export const isLeaf=n=>!!n&&n.children===undefined;
export const maxOf=n=>isLeaf(n)?n.key:n.R;
const leaf=key=>({key});
// O(1): recompute L, M, R from the children. A node with 1 or 4 children exists only while it carries the
// infringement; R (the subtree maximum) is still kept correct so the parent's values stay right.
function setMaxima(v){const c=v.children,k=c.length;v.L=k>=2?maxOf(c[0]):null;v.M=k===3?maxOf(c[1]):null;v.R=maxOf(c[k-1]);}
function internal(children){const v={children,L:null,M:null,R:null};setMaxima(v);return v;}
function checkKey(a){if(!Number.isSafeInteger(a))throw new RangeError('Use a safe integer key');}

/** Walk from the root to a leaf: go to the first child whose subtree maximum is at least a (L, then M), else right. */
function descend(tree,a){
 const path=[];let v=tree;
 while(!isLeaf(v)){path.push(v);const c=v.children;v=a<=v.L?c[0]:(c.length===3&&a<=v.M)?c[1]:c[c.length-1];}
 return {leaf:v,path};
}
/** search(a): the leaf reached holds the smallest key ≥ a, or the maximum when a exceeds every key. */
export function search(tree,a){
 checkKey(a);
 if(!tree)return {found:false,leaf:null,depth:0,maxima:[]};
 const {leaf:l,path}=descend(tree,a);
 return {found:l.key===a,leaf:l.key,depth:path.length,maxima:path.map(v=>[v.L,v.M,v.R])};
}
export const contains=(tree,a)=>search(tree,a).found;
export function keysOf(tree){const out=[];const w=n=>{if(!n)return;if(isLeaf(n))out.push(n.key);else n.children.forEach(w);};w(tree);return out;}
export function copy(n,map,flags){
 if(!n)return null;
 const c=isLeaf(n)?{key:n.key}:{children:n.children.map(x=>copy(x,map,flags)),L:n.L,M:n.M,R:n.R};
 if(flags?.changed?.has(n))c.changed=true;
 if(flags?.infringement===n)c.infringement=true;
 map?.set(n,c);return c;
}
function recorder(){
 const steps=[],events=[];
 const snap=(tree,event,infringement=null,changed=[])=>{
  events.push(event);
  steps.push({event,tree:copy(tree,null,{infringement,changed:new Set(changed)}),infringement:!!infringement,completed:false});
 };
 const done=()=>{if(steps.length)steps[steps.length-1].completed=true;return {events,steps};};
 return {snap,done};
}

/**
 * Insert a by absorb(a, b), where b is the smallest leaf larger than a: a becomes b's immediate left sibling.
 * If a is larger than every key, a becomes the right sibling of the maximum leaf instead.
 * A parent left with 4 children is the infringement: it splits off a new left-parent holding its two leftmost
 * children, and absorb(left-parent, parent) repeats one level up. If the node that splits is the root, a new
 * root is made above it. O(1) work per level, O(log n) in all.
 */
export function insert(tree,a){
 checkKey(a);
 const {snap,done}=recorder();
 if(!tree){const t=leaf(a);snap(t,'The tree was empty: the leaf '+a+' is the whole tree.',null,[t]);return {tree:t,added:true,...done()};}
 const {leaf:l,path}=descend(tree,a);
 if(l.key===a)return {tree,added:false,events:['Key '+a+' is already a leaf; the set is unchanged.'],steps:[]};
 const x=leaf(a),right=a>l.key;
 if(!path.length){
  tree=internal(right?[l,x]:[x,l]);
  snap(tree,right?a+' is larger than every key, so it becomes the right sibling of the maximum leaf '+l.key+'. That leaf is the root, so a new root is made above both.'
   :'absorb('+a+', '+l.key+'): '+l.key+' is the root, so a new root is made with children '+a+' and '+l.key+'.',null,[x,tree]);
  return {tree,added:true,...done()};
 }
 let f=path.pop();
 f.children.splice(f.children.indexOf(l)+(right?1:0),0,x);
 setMaxima(f);if(right)for(let i=path.length-1;i>=0;i--)setMaxima(path[i]);
 let text=right?a+' is larger than every key, so it becomes the right sibling of the maximum leaf '+l.key+'.'
  :'absorb('+a+', '+l.key+'): '+a+' becomes the left sibling of '+l.key+', the smallest leaf larger than '+a+'.';
 if(f.children.length<=3){snap(tree,text+' The parent now has '+f.children.length+' children: the tree is legal.',null,[x]);return {tree,added:true,...done()};}
 snap(tree,text+' The parent now has 4 children: this is the infringement.',f,[x]);
 for(;;){
  const g=internal(f.children.splice(0,2));setMaxima(f);
  if(!path.length){
   tree=internal([g,f]);
   snap(tree,'Split: a new left-parent takes the two leftmost children. The split node was the root, so a new root is made with the left-parent and the old root as children; the height grows by one.',null,[g,f,tree]);
   break;
  }
  const p=path.pop();p.children.splice(p.children.indexOf(f),0,g);setMaxima(p);
  text='Split: a new left-parent takes the two leftmost children, and absorb(left-parent, split node) makes it the left sibling of the split node, one level up.';
  if(p.children.length<=3){snap(tree,text+' That parent now has '+p.children.length+' children: the tree is legal.',null,[g,f]);break;}
  snap(tree,text+' That parent now has 4 children: the infringement has climbed one level.',p,[g,f]);
  f=p;
 }
 return {tree,added:true,...done()};
}

/**
 * discard(a): remove the leaf a. A parent left with one child is the infringement. If it and an adjacent sibling
 * have at least 4 children together, the sibling lends one (borrow) and the repair stops. Otherwise the two merge
 * into one parent, the other parent is discarded one level up, and the infringement climbs. A root with a single
 * child is removed. When either node could be kept, the left one is kept; the left sibling is tried first.
 * The set must keep at least 2 elements: a deletion that would leave fewer is refused.
 */
export function discard(tree,a){
 checkKey(a);
 if(!tree)return {tree,removed:false,events:['The tree is empty.'],steps:[]};
 const {leaf:l,path}=descend(tree,a);
 if(l.key!==a)return {tree,removed:false,events:['Key '+a+' is not a leaf; the set is unchanged.'],steps:[]};
 if(!path.length||(path.length===1&&tree.children.length===2))return {tree,removed:false,refused:true,events:['The set must keep at least 2 elements, so '+a+' stays.'],steps:[]};
 const {snap,done}=recorder();
 let f=path.pop();
 f.children.splice(f.children.indexOf(l),1);
 setMaxima(f);for(let i=path.length-1;i>=0;i--)setMaxima(path[i]);
 if(f.children.length>=2){snap(tree,'Remove the leaf '+a+'. Its parent still has '+f.children.length+' children: the tree is legal.',null,[f]);return {tree,removed:true,...done()};}
 snap(tree,'Remove the leaf '+a+'. Its parent has one child left: this is the infringement.',f,[f]);
 for(;;){
  if(!path.length){
   tree=f.children[0];
   snap(tree,'Remove the root: the root has a single child, which becomes the new root. The height drops by one.');
   break;
  }
  const g=path[path.length-1],i=g.children.indexOf(f);
  const left=i>0?g.children[i-1]:null,right=i+1<g.children.length?g.children[i+1]:null;
  if(left&&left.children.length===3){
   f.children.unshift(left.children.pop());setMaxima(left);setMaxima(f);setMaxima(g);
   snap(tree,'Borrow from left sibling: it has 3 children, so its rightmost child moves over and both nodes have 2. The repair stops.',null,[left,f]);break;
  }
  if(right&&right.children.length===3){
   f.children.push(right.children.shift());setMaxima(right);setMaxima(f);setMaxima(g);
   snap(tree,'Borrow from right sibling: it has 3 children, so its leftmost child moves over and both nodes have 2. The repair stops.',null,[right,f]);break;
  }
  let kept;
  if(left){left.children.push(f.children[0]);g.children.splice(i,1);setMaxima(left);kept=left;}
  else{f.children.push(...right.children);g.children.splice(i+1,1);setMaxima(f);kept=f;}
  setMaxima(g);path.pop();
  const text=(left?'Merge with left sibling: the left sibling takes the lone child':'Merge with right sibling: the node keeps its lone child and takes both of the right sibling\'s children')+
   ', so the kept left node has 3 children; the other parent is discarded one level up.';
  if(g.children.length>=2){snap(tree,text+' Their parent still has '+g.children.length+' children: the tree is legal.',null,[kept]);break;}
  snap(tree,text+' Their parent has one child left: the infringement has climbed one level.',g,[kept]);
  f=g;
 }
 return {tree,removed:true,...done()};
}

/**
 * Check every invariant: 2 or 3 children per internal node, all leaves at one depth, leaves strictly increasing,
 * and L, M, R equal to the subtree maxima (M null without a middle child). Height counts edges.
 */
export function validate(tree){
 if(!tree)return {valid:true,height:null,count:0,keys:[],reason:''};
 let depth=null;const keys=[];
 const fail=r=>{throw {invariant:r};};
 const walk=(n,d)=>{
  if(isLeaf(n)){
   if(!Number.isSafeInteger(n.key))fail('leaf key');
   if(depth===null)depth=d;else if(depth!==d)fail('unequal leaf depths');
   if(keys.length&&n.key<=keys[keys.length-1])fail('leaves out of order');
   keys.push(n.key);return n.key;
  }
  const k=n.children?.length;if(k!==2&&k!==3)fail('an internal node has '+k+' children');
  const m=n.children.map(c=>walk(c,d+1));
  if(n.L!==m[0]||n.M!==(k===3?m[1]:null)||n.R!==m[k-1])fail('L/M/R differ from the subtree maxima');
  return m[k-1];
 };
 try{walk(tree,0);}catch(e){if(e&&e.invariant)return {valid:false,height:depth,count:keys.length,keys,reason:e.invariant};throw e;}
 return {valid:true,height:depth,count:keys.length,keys,reason:''};
}
/** Insert keys in order from the empty tree; states[i] is the tree after the first i insertions. */
export function build(values){
 let tree=null;const states=[{tree:null,inserted:null,events:['Empty tree'],steps:[]}];
 for(const key of values){const r=insert(tree,key);tree=r.tree;states.push({tree:copy(tree),inserted:key,added:r.added,events:r.events,steps:r.steps});}
 return {tree,states};
}
