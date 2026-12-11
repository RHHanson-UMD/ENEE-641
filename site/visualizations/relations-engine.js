/**
 * Sets, relations and functions: a pure engine for site/visualizations/sets-relations-functions.html.
 * A finite set is an array of distinct labels (numbers or strings); a binary relation R on A is a list of ordered
 * pairs [a, b] with a, b ∈ A, read R(a, b). Property checks scan pairs in the order of A (x slowest, then y, then z),
 * so the counterexample each check reports is the first one in that order. No DOM access here.
 */

export const fmt=x=>String(x);
export const fmtPair=([a,b])=>`(${fmt(a)}, ${fmt(b)})`;
export const fmtSet=xs=>`{${xs.map(fmt).join(', ')}}`;

/** All pairs (a, b) of A × A, in order, for which pred(a, b) holds. */
export function relationFrom(A,pred){const out=[];for(const a of A)for(const b of A)if(pred(a,b))out.push([a,b]);return out;}

/** A membership test for a relation given as a list of pairs. Throws on a pair outside A × A. */
export function holder(A,R){
 const index=new Map(A.map((a,i)=>[a,i]));if(index.size!==A.length)throw new Error('set elements must be distinct');
 const n=A.length,bits=new Uint8Array(n*n);
 for(const p of R){
  if(!Array.isArray(p)||p.length!==2||!index.has(p[0])||!index.has(p[1]))throw new Error('pair outside A × A: '+JSON.stringify(p));
  bits[index.get(p[0])*n+index.get(p[1])]=1;
 }
 return (a,b)=>bits[index.get(a)*n+index.get(b)]===1;
}

/** Reflexive, symmetric, antisymmetric and transitive, each with the first counterexample when it fails. */
export function properties(A,R){
 const has=holder(A,R);
 let reflexive=null,symmetric=null,antisymmetric=null,transitive=null;
 for(const x of A)if(!has(x,x)){reflexive=[x,x];break;}
 outer:for(const x of A)for(const y of A)if(has(x,y)&&!has(y,x)){symmetric=[x,y];break outer;}
 outer2:for(const x of A)for(const y of A)if(x!==y&&has(x,y)&&has(y,x)){antisymmetric=[x,y];break outer2;}
 outer3:for(const x of A)for(const y of A){if(!has(x,y))continue;for(const z of A)if(has(y,z)&&!has(x,z)){transitive=[x,y,z];break outer3;}}
 return {
  reflexive:{holds:reflexive===null,missing:reflexive},
  symmetric:{holds:symmetric===null,pair:symmetric},
  antisymmetric:{holds:antisymmetric===null,pair:antisymmetric},
  transitive:{holds:transitive===null,triple:transitive},
 };
}
export const isEquivalence=(A,R)=>{const p=properties(A,R);return p.reflexive.holds&&p.symmetric.holds&&p.transitive.holds;};
export const isPartialOrder=(A,R)=>{const p=properties(A,R);return p.reflexive.holds&&p.antisymmetric.holds&&p.transitive.holds;};

/** The set [a] = {x ∈ A : R(a, x)} for each a, in the order of A. For any relation, equivalence or not. */
export function relatedSets(A,R){const has=holder(A,R);return A.map(a=>({of:a,members:A.filter(x=>has(a,x))}));}

/** The equivalence classes of an equivalence relation, each in the order of A, listed by their first element. */
export function equivalenceClasses(A,R){
 if(!isEquivalence(A,R))throw new Error('not an equivalence relation');
 const seen=new Set(),classes=[];
 for(const s of relatedSets(A,R)){if(seen.has(s.of))continue;for(const x of s.members)seen.add(x);classes.push(s.members);}
 return classes;
}

/** f: A → B given as a Map or object from each a ∈ A to f(a) ∈ B. Injective, surjective and bijective, with witnesses. */
export function functionProperties(A,B,f){
 const at=a=>f instanceof Map?f.get(a):f[a];
 for(const a of A)if(!B.includes(at(a)))throw new Error(`f(${fmt(a)}) is not in the codomain`);
 const first=new Map();let collision=null;
 for(const a of A){const v=at(a);if(first.has(v)){collision??=[first.get(v),a];}else first.set(v,a);}
 const missed=B.filter(b=>!first.has(b));
 return {injective:collision===null,collision,surjective:missed.length===0,missed,bijective:collision===null&&missed.length===0,image:[...first.keys()]};
}

// ---------- set operations (finite sets as arrays, results in the order of the first argument) ----------
export const union=(A,B)=>[...A,...B.filter(x=>!A.includes(x))];
export const intersection=(A,B)=>A.filter(x=>B.includes(x));
export const difference=(A,B)=>A.filter(x=>!B.includes(x));
export const product=(A,B)=>A.flatMap(a=>B.map(b=>[a,b]));
export const powerSetSize=A=>2**A.length;
/** Number of binary relations on an n-element set: subsets of A × A. */
export const relationCount=n=>2**(n*n);

// ---------- worked examples on the page ----------
const range=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
/** The property-check table: each row is a relation on a small set. */
export const TABLE_EXAMPLES=[
 {id:'mod3',label:'a ≡ b (mod 3)',set:range(0,8),pred:(a,b)=>(a-b)%3===0},
 {id:'divides',label:'a divides b',set:[1,2,3,4,6,12],pred:(a,b)=>b%a===0},
 {id:'near',label:'|a − b| ≤ 1',set:[1,2,3,4],pred:(a,b)=>Math.abs(a-b)<=1},
 {id:'less',label:'a < b',set:[1,2,3,4],pred:(a,b)=>a<b},
 {id:'empty',label:'the empty relation',set:[1,2,3],pred:()=>false},
];
export const tableRow=ex=>{const R=relationFrom(ex.set,ex.pred);return {id:ex.id,pairs:R.length,...properties(ex.set,R)};};

// ---------- relation explorer on a four-element set ----------
export const GRID_SET=['a','b','c','d'];
const P=s=>s.split(' ').filter(Boolean).map(t=>[t[0],t[1]]);
/** Explorer presets: pairs written as two letters, "ab" for (a, b). */
export const GRID_PRESETS=[
 {id:'default',label:'Original example',pairs:P('aa bb cc dd ab ba bc cb')},
 {id:'two-classes',label:'Two classes',pairs:P('aa bb cc dd ac ca bd db')},
 {id:'chain',label:'A chain a, b, c, d',pairs:P('aa bb cc dd ab ac ad bc bd cd')},
 {id:'empty',label:'Empty relation',pairs:[]},
 {id:'all',label:'All pairs',pairs:P('aa ab ac ad ba bb bc bd ca cb cc cd da db dc dd')},
];
export const DEFAULT_GRID=GRID_PRESETS[0];

/** Pairs of the set in grid order (row x, then column y) from a predicate on labels. */
export const gridPairs=has=>relationFrom(GRID_SET,has);
/** Toggle the pair (x, y) in R; returns a new list in grid order. */
export function toggle(R,x,y){const has=holder(GRID_SET,R);return gridPairs((a,b)=>(a===x&&b===y)?!has(a,b):has(a,b));}

/** The explorer's readouts for a relation on GRID_SET, as displayed text. */
export function describe(R,A=GRID_SET){
 const pairs=relationFrom(A,holder(A,R)),p=properties(A,pairs),n=A.length;
 const ref=p.reflexive.holds?'yes':`no: ${fmtPair(p.reflexive.missing)} is missing`;
 const sym=p.symmetric.holds?'yes':`no: ${fmtPair(p.symmetric.pair)} is in R but ${fmtPair([p.symmetric.pair[1],p.symmetric.pair[0]])} is not`;
 const t=p.transitive.triple;
 const tra=p.transitive.holds?'yes':`no: ${fmtPair([t[0],t[1]])} and ${fmtPair([t[1],t[2]])} are in R but ${fmtPair([t[0],t[2]])} is not`;
 const failed=[['reflexive',p.reflexive],['symmetric',p.symmetric],['transitive',p.transitive]].filter(([,v])=>!v.holds).map(([k])=>k);
 let eq;
 if(!failed.length){const cl=equivalenceClasses(A,pairs);eq=`yes, ${cl.length} class${cl.length===1?'':'es'}: ${cl.map(fmtSet).join(', ')}`;}
 else eq=`no: not ${failed.join(', not ')}`;
 return {count:`${pairs.length} of ${n*n} pairs`,pairs:pairs.length?`R = {${pairs.map(fmtPair).join(', ')}}`:'R = ∅',reflexive:ref,symmetric:sym,transitive:tra,equivalence:eq};
}
