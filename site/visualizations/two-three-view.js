/**
 * Shared DOM drawing for the leaf-oriented 2–3 tree pages (two-three-tree.html, balanced-deletion.html).
 * Internal nodes show their stored maxima L, M, R ("–" for the missing middle); leaves show the keys.
 * A node carrying the infringement (4 children after an absorb, 1 child during a deletion) shows the maxima of
 * its actual children and an "infringement" badge. Nodes changed by the current step have class "changed".
 * The pages style the classes tt-sub, tt-node, tt-leaf, tt-cell, tt-badge, tt-children and tt-empty.
 */
import {isLeaf,maxOf} from './two-three-engine.js';
export function treeElement(doc,tree){
 const el=(tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const make=n=>{
  const wrap=el('div','tt-sub');
  if(isLeaf(n)){wrap.append(el('div','tt-leaf'+(n.changed?' changed':''),String(n.key)));return wrap;}
  const k=n.children.length,legal=k===2||k===3;
  const box=el('div','tt-node'+(n.changed?' changed':'')+(n.infringement?' infringement':''));
  if(n.infringement)box.append(el('span','tt-badge',k===1?'infringement: 1 child':'infringement: '+k+' children'));
  const labels=legal?['L','M','R']:n.children.map((_,i)=>'child '+(i+1)+' max');
  const values=legal?[n.L,n.M,n.R]:n.children.map(maxOf);
  labels.forEach((label,i)=>{const cell=el('span','tt-cell');cell.append(el('small','',label),el('b','',values[i]===null?'–':String(values[i])));box.append(cell);});
  wrap.append(box);
  const kids=el('div','tt-children');n.children.forEach(c=>kids.append(make(c)));wrap.append(kids);
  return wrap;
 };
 return tree?make(tree):el('div','tt-empty','Empty tree');
}
/** Text form for screen readers: each internal node lists its children in brackets; leaves are keys. */
export function treeText(tree){
 const t=n=>isLeaf(n)?String(n.key):(n.infringement?'infringement ':'')+'node ['+n.children.map(t).join(', ')+']';
 return tree?t(tree):'empty tree';
}
