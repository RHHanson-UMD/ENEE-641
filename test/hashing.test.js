import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {divisionHash,universalHash,chainTable,openAddress} from '../site/visualizations/hashing-engine.js';
test('universal hash calculator default p=13,m=5,a=4,b=7,k=9 returns 4',()=>assert.equal(universalHash(9,4,7,13,5),4));
test('linear probing of the default keys 47,27,39,63,29,13',()=>{
 const a=openAddress([47,27,39,63,29,13],10,'linear');
 assert.deepEqual(a.table,[29,null,null,63,13,null,null,47,27,39]);
 assert.deepEqual(a.traces.map(x=>x.path),[[7],[7,8],[9],[3],[9,0],[3,4]]);
});
test('quadratic probing may fail to visit all slots',()=>{
 const a=openAddress([47,27,39,63,29,13],10,'quadratic');
 assert.equal(a.traces.length,6);assert.ok(a.traces.every(x=>x.path.length<=10));});
test('chaining and load factor',()=>{const a=chainTable([1,6,11,2],5);assert.deepEqual(a.slots[1],[11,6,1]);assert.equal(a.loadFactor,.8);});
test('invalid parameters rejected',()=>{assert.throws(()=>divisionHash(1,0));assert.throws(()=>universalHash(9,0,7,13,5));assert.throws(()=>chainTable([-1],4));});

const html=readFileSync(new URL('../site/visualizations/hashing.html',import.meta.url),'utf8');
const ENT={minus:'−',alpha:'α',Theta:'Θ',Omega:'Ω',Sigma:'Σ',middot:'·',le:'≤',ge:'≥',ne:'≠',sup2:'²',rsquo:'’',ldquo:'“',rdquo:'”',hellip:'…',lfloor:'⌊',rfloor:'⌋',lceil:'⌈',rceil:'⌉',infin:'∞',radic:'√',equiv:'≡',isin:'∈',rarr:'→',prime:'′',asymp:'≈',sect:'§',lt:'<',gt:'>',amp:'&'};
const visible=html.replace(/<script[\s\S]*?<\/script>/g,' ').replace(/<style[\s\S]*?<\/style>/g,' ').replace(/<[^>]+>/g,'').replace(/&([A-Za-z0-9]+);/g,(m,e)=>ENT[e]??' ');
test('hashing page: notation, theorem order, pairwise-only remark and neutral wording',()=>{
 assert.match(html,/<p class="notation-line"><strong>Notation\.<\/strong> This page uses/);
 assert.match(visible,/α = n\/m for the load factor; α means nothing else here/);
 const at=['chaining','suh-yardstick','hash-functions','universal','open-addressing','perfect-hashing'].map(id=>html.indexOf('id="'+id+'"'));
 assert.ok(at.every(x=>x>=0));for(let i=1;i<at.length;i++)assert.ok(at[i-1]<at[i]);
 let last=-1;for(const th of ['Theorem 11.1','Theorem 11.2','Theorem 11.3','Corollary 11.4','Theorem 11.5','Theorem 11.9','Corollary 11.12']){const i=visible.indexOf(th);assert.ok(i>last,th);last=i;}
 assert.match(visible,/Pairwise only\./);assert.match(visible,/at the head of its list/);assert.match(visible,/\|Hp,m\| = p\(p − 1\)/);
 assert.doesNotMatch(html,/ᵦ|ₐ/);
 assert.doesNotMatch(visible,/\b(the course|the instructor|in class|in lecture|lectures?|slides|syllabus|the source)\b/i);
 for(const id of ['keys','m','chain','chain-output','method','probe','reset','probe-output','k','aa','bb','p','mm','hash','hash-output'])assert.ok(html.includes('id="'+id+'"'),id);
});
test('hashing page: division and multiplication examples are computed correctly',()=>{
 const isPrime=n=>{if(n<2)return false;for(let d=2;d*d<=n;d++)if(n%d===0)return false;return true;};
 assert.ok(isPrime(307));assert.equal(divisionHash(5000,307),88);assert.equal(5000-16*307,88);assert.equal((1200/307).toFixed(1),'3.9');
 for(const k of [512,1024,1536])assert.equal(divisionHash(k,256),0);
 const A=(Math.sqrt(5)-1)/2,f=(1234*A)%1;assert.equal(Math.floor(64*f),41);assert.ok(Math.abs(1234*A-762.654)<1e-3);
});
test('H_{p,m} is universal by exhaustive count, with the three proof steps checked',()=>{
 for(const [p,m] of [[5,2],[7,3],[11,4],[13,5],[17,6]]){
  const H=[];for(let a=1;a<p;a++)for(let b=0;b<p;b++)H.push([a,b]);assert.equal(H.length,p*(p-1));
  for(let k=0;k<p;k++)for(let l=k+1;l<p;l++){let coll=0;const seen=new Set();
   for(const [a,b] of H){const r=(a*k+b)%p,s=(a*l+b)%p;assert.notEqual(r,s);seen.add(r+','+s);if(universalHash(k,a,b,p,m)===universalHash(l,a,b,p,m))coll++;}
   assert.equal(seen.size,p*(p-1));assert.ok(coll<=H.length/m,`p=${p} m=${m} k=${k} l=${l}`);}
  for(let r=0;r<p;r++){let bad=0;for(let s=0;s<p;s++)if(s!==r&&(s-r)%m===0)bad++;assert.ok(bad<=Math.ceil(p/m)-1&&Math.ceil(p/m)-1<=(p-1)/m);}
 }
});
test('universality is pairwise only: a universal family whose triples collide far more than 1/m^2',()=>{
 // Keys x,y,z and m=3: the 3 constant functions plus the 6 one-to-one functions.
 const m=3,H=[[0,0,0],[1,1,1],[2,2,2],[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
 for(const [i,j] of [[0,1],[0,2],[1,2]])assert.ok(H.filter(h=>h[i]===h[j]).length<=H.length/m);
 const triple=H.filter(h=>h[0]===h[1]&&h[1]===h[2]).length/H.length;
 assert.equal(triple,1/3);assert.ok(triple>1/(m*m));
});
