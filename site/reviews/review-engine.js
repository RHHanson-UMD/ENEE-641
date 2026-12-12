/**
 * ENEE 641 review set: solvers and items. Every instance is this site's own (or reuses an original default from a
 * lesson page); every computed answer comes from a solver here or from a lesson engine, and
 * test/review-engine.test.js checks each against an independent oracle.
 * Citations name the CLRS chapter (or course topic) and an open source.
 * `page` links are relative to the site root (site/review.html uses them directly).
 */
import {analyzeUndirected,dfsTrace,eulerTrace} from '../visualizations/graph-structure-engine.js';
import {DFS_EXAMPLES} from '../visualizations/dfs-examples.js';
import {STRUCTURE_EXAMPLES} from '../visualizations/structure-examples.js';
import {insert as rbInsert} from '../visualizations/red-black-engine.js';
import {insert as ttInsert,build as ttBuild,discard as ttDiscard,validate as ttValidate,isLeaf as ttIsLeaf} from '../visualizations/two-three-engine.js';
import {redBlackDelete} from '../visualizations/balanced-deletion-engine.js';
import {SCENARIOS} from '../visualizations/balanced-deletion-scenarios.js';
import {formulaExamples,reductionGraph,selectedCompatible} from '../visualizations/reduction-engine.js';
import {figureGraphs} from '../visualizations/figure34-15-engine.js';
import {evaluateSubsetSum,DEFAULT_ASSIGNMENT} from '../visualizations/subset-sum-engine.js';
import {vertexCoverDefault,tspDefault,setCoverDefault,subsetSumDefault,trimDefault} from '../visualizations/ch35-default-examples.js';
import {approxVertexCover,optimumCover} from '../visualizations/vertex-cover-engine.js';
import {metricTsp,setCover,trim,exactSubsetSum,approxSubsetSum} from '../visualizations/approximation-engine.js';
import {prefixTrace} from '../visualizations/parallel-algorithms-engine.js';
import {analyze,parse,cnfSteps,negationSteps,NEGATION_PRESETS,quantifierOrder} from '../visualizations/logic-engine.js';
import {relationFrom,properties,equivalenceClasses,isPartialOrder,functionProperties,holder,describe as describeRelation} from '../visualizations/relations-engine.js';
import {countSelections,exactMoments,fmtQ,Q,add,mul,sub,div} from '../visualizations/probability-engine.js';
import {arithmeticSum,squareSum,geometricSeries,kxSeries,integralBounds,ratioTail} from '../visualizations/summations-engine.js';
import {listRank,costs} from '../visualizations/parallel-prefix-engine.js';

// ---------- open sources ----------
const W=(title,slug)=>({title:'Wikipedia, "'+title+'"',url:'https://en.wikipedia.org/wiki/'+slug,license:'CC BY-SA 4.0'});
const ERICKSON=ch=>({title:'Jeff Erickson, Algorithms'+(ch?', '+ch:''),url:'https://jeffe.cs.illinois.edu/teaching/algorithms/',license:'CC BY 4.0'});
const MCS={title:'Lehman, Leighton & Meyer, Mathematics for Computer Science (MIT OCW 6.042J)',url:'https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/',license:'CC BY-NC-SA 4.0'};
const ODS=ch=>({title:'Pat Morin, Open Data Structures'+(ch?', '+ch:''),url:'https://opendatastructures.org/',license:'CC BY 2.5'});

// ---------- foundations ----------
export function insertionSortStates(a){const x=[...a],states=[];for(let j=1;j<x.length;j++){const key=x[j];let i=j-1;while(i>=0&&x[i]>key){x[i+1]=x[i];i--;}x[i+1]=key;states.push({key,array:[...x]});}return states;}
/** Growth rates as log2 f(n) written in L = lg n, for ordering functions of n. */
export const GROWTH={'(lg n)^5':L=>5*Math.log2(L),'n lg n':L=>L+Math.log2(L),'n^1.5':L=>1.5*L,'n^2 / lg n':L=>2*L-Math.log2(L),'2^((lg n)^2)':L=>L*L};
export function orderByGrowth(names){return [...names].sort((a,b)=>GROWTH[a](1e6)-GROWTH[b](1e6));}
/** Master theorem, including the extended case 2, for f(n) = n^p (lg n)^k with k >= 0. */
export function masterTheorem(a,b,p,k=0){
 const c=Math.log(a)/Math.log(b),eps=1e-9,fmt=(e,l)=>(Math.abs(e-1)<eps?'n':Math.abs(e)<eps?'':'n^'+(Number.isInteger(+e.toFixed(9))?+e.toFixed(9):'log_'+b+' '+a))+(l?(l===1?' lg n':' lg^'+l+' n'):'');
 if(p<c-eps)return {case:1,critical:c,bound:'Θ('+fmt(c,0)+')'};
 if(Math.abs(p-c)<eps)return {case:2,critical:c,bound:'Θ('+fmt(c,k+1).trim()+')'};
 return {case:3,critical:c,bound:'Θ('+fmt(p,k).trim()+')'};
}
export function evalRecurrence(T,n,memo=new Map()){if(n<=1)return 1;if(memo.has(n))return memo.get(n);const v=T(n,m=>evalRecurrence(T,m,memo));memo.set(n,v);return v;}

// ---------- sorting, heaps, selection ----------
export const isMaxHeap=a=>a.every((v,i)=>i===0||a[Math.floor((i-1)/2)]>=v);
function siftDown(a,i,n,swaps){for(;;){const l=2*i+1,r=l+1;let m=i;if(l<n&&a[l]>a[m])m=l;if(r<n&&a[r]>a[m])m=r;if(m===i)return;swaps.push([a[i],a[m]]);[a[i],a[m]]=[a[m],a[i]];i=m;}}
export function buildMaxHeap(input){const a=[...input],swaps=[];for(let i=Math.floor(a.length/2)-1;i>=0;i--)siftDown(a,i,a.length,swaps);return {heap:a,swaps};}
export function extractMax(heap,times){const a=[...heap],out=[];for(let t=0;t<times;t++){out.push(a[0]);a[0]=a[a.length-1];a.pop();siftDown(a,0,a.length,[]);}return {extracted:out,heap:a};}
export function lomutoPartition(input){const a=[...input],x=a[a.length-1];let i=-1;for(let j=0;j<a.length-1;j++)if(a[j]<=x){i++;[a[i],a[j]]=[a[j],a[i]];}[a[i+1],a[a.length-1]]=[a[a.length-1],a[i+1]];return {array:a,pivot:x,index:i+1};}
export function countingSort(a,k){const c=Array(k+1).fill(0);for(const x of a)c[x]++;for(let i=1;i<=k;i++)c[i]+=c[i-1];const cumulative=[...c],out=Array(a.length);for(let j=a.length-1;j>=0;j--){out[c[a[j]]-1]=a[j];c[a[j]]--;}return {cumulative,output:out};}
export function radixPasses(a,digits){const passes=[];let x=[...a];for(let d=0;d<digits;d++){const p=10**d,buckets=Array.from({length:10},()=>[]);for(const v of x)buckets[Math.floor(v/p)%10].push(v);x=buckets.flat();passes.push([...x]);}return passes;}
export function selectIth(a,i){return [...a].sort((x,y)=>x-y)[i-1];}

// ---------- hashing ----------
export function chainedTable(keys,m){const t=Array.from({length:m},()=>[]);for(const k of keys)t[k%m].unshift(k);return t;}
export function linearProbeTable(keys,m){const t=Array(m).fill(null),probes=[];for(const k of keys){let i=0;while(t[(k%m+i)%m]!==null)i++;t[(k%m+i)%m]=k;probes.push(i+1);}return {table:t,probes};}

// ---------- search trees ----------
export function bstBuild(keys){let root=null;for(const k of keys){const z={key:k,left:null,right:null,parent:null};let y=null,x=root;while(x){y=x;x=k<x.key?x.left:x.right;}z.parent=y;if(!y)root=z;else if(k<y.key)y.left=z;else y.right=z;}return root;}
const bstMin=x=>{while(x.left)x=x.left;return x;};
export function bstSuccessor(root,key){let x=root;while(x&&x.key!==key)x=key<x.key?x.left:x.right;if(!x)return null;if(x.right)return bstMin(x.right).key;let y=x.parent;while(y&&x===y.right){x=y;y=y.parent;}return y?y.key:null;}
export function bstDeleteCLRS(root,key){
 let z=root;while(z&&z.key!==key)z=key<z.key?z.left:z.right;if(!z)return {root,successor:null};
 const transplant=(u,v)=>{if(!u.parent)root=v;else if(u===u.parent.left)u.parent.left=v;else u.parent.right=v;if(v)v.parent=u.parent;};
 let successor=null;
 if(!z.left)transplant(z,z.right);else if(!z.right)transplant(z,z.left);
 else{const y=bstMin(z.right);successor=y.key;if(y.parent!==z){transplant(y,y.right);y.right=z.right;y.right.parent=y;}transplant(z,y);y.left=z.left;y.left.parent=y;}
 return {root,successor};
}
export const preorder=n=>n?[n.key,...preorder(n.left),...preorder(n.right)]:[];
export function rbInsertCases(keys){let root=null;const log=[];for(const k of keys){const r=rbInsert(root,k);root=r.root;log.push({key:k,events:r.events});}return {root,log};}
export function ttInsertAll(keys){let t=null;const log=[];for(const k of keys){const r=ttInsert(t,k);t=r.tree;log.push({key:k,events:r.events});}return {tree:t,log};}
/** A leaf-oriented 2–3 tree as text, one line per depth: each internal node as (L · M · R), with – for a missing middle
 *  child, then the leaves grouped by parent in braces. Depth counts edges from the root. */
export function ttLevels(tree){
 if(!tree)return [];if(ttIsLeaf(tree))return ['leaves, depth 0: {'+tree.key+'}'];
 const lines=[];let level=[tree];
 for(let d=0;!ttIsLeaf(level[0]);d++){
  lines.push('depth '+d+': '+level.map(v=>'(L '+v.L+' · M '+(v.M??'–')+' · R '+v.R+')').join(' '));
  if(ttIsLeaf(level[0].children[0]))lines.push('leaves, depth '+(d+1)+': '+level.map(v=>'{'+v.children.map(c=>c.key).join(', ')+'}').join(' '));
  level=level.flatMap(v=>v.children);
 }
 return lines;
}

// ---------- augmented trees ----------
export function osTree(keys){const root=bstBuild(keys);const size=n=>n?(n.size=1+size(n.left)+size(n.right)):0;size(root);return root;}
export function osSelect(x,i){for(;;){const r=(x.left?.size??0)+1;if(i===r)return x.key;if(i<r)x=x.left;else{i-=r;x=x.right;}}}
export function osRank(root,key){let x=root,r=0;while(x){if(key<x.key)x=x.left;else{r+=(x.left?.size??0)+1;if(key===x.key)return r;x=x.right;}}return null;}
export function intervalTree(intervals){const root=bstBuild(intervals.map(i=>i[0]));const map=new Map(intervals.map(i=>[i[0],i]));const fill=n=>{if(!n)return -Infinity;n.int=map.get(n.key);n.max=Math.max(n.int[1],fill(n.left),fill(n.right));return n.max;};fill(root);return root;}
export const overlap=(a,b)=>a[0]<=b[1]&&b[0]<=a[1];
export function intervalSearch(root,q){let x=root;const path=[];while(x&&!overlap(x.int,q)){path.push(x.int);x=x.left&&x.left.max>=q[0]?x.left:x.right;}return {found:x?x.int:null,path};}

// ---------- dynamic programming ----------
export function rodCut(prices,n){const r=[0],first=[0];for(let j=1;j<=n;j++){let best=-Infinity,cut=0;for(let i=1;i<=j;i++)if(prices[i-1]+r[j-i]>best){best=prices[i-1]+r[j-i];cut=i;}r.push(best);first.push(cut);}const cuts=[];for(let j=n;j>0;j-=first[j])cuts.push(first[j]);return {revenue:r[n],table:r,cuts};}
export function matrixChainOrder(p){const n=p.length-1,m=Array.from({length:n},()=>Array(n).fill(0)),s=Array.from({length:n},()=>Array(n).fill(0));for(let len=2;len<=n;len++)for(let i=0;i+len-1<n;i++){const j=i+len-1;m[i][j]=Infinity;for(let k=i;k<j;k++){const q=m[i][k]+m[k+1][j]+p[i]*p[k+1]*p[j+1];if(q<m[i][j]){m[i][j]=q;s[i][j]=k;}}}const paren=(i,j)=>i===j?'A'+(i+1):'('+paren(i,s[i][j])+paren(s[i][j]+1,j)+')';return {cost:m[0][n-1],m,parenthesization:paren(0,n-1)};}
export function lcs(x,y){const c=Array.from({length:x.length+1},()=>Array(y.length+1).fill(0));for(let i=1;i<=x.length;i++)for(let j=1;j<=y.length;j++)c[i][j]=x[i-1]===y[j-1]?c[i-1][j-1]+1:Math.max(c[i-1][j],c[i][j-1]);let i=x.length,j=y.length,out='';while(i&&j){if(x[i-1]===y[j-1]){out=x[i-1]+out;i--;j--;}else if(c[i-1][j]>=c[i][j-1])i--;else j--;}return {length:c[x.length][y.length],sequence:out};}
export function knapsack01(items,cap){const best=Array.from({length:items.length+1},()=>Array(cap+1).fill(0));items.forEach(([w,v],i)=>{for(let c=0;c<=cap;c++)best[i+1][c]=Math.max(best[i][c],w<=c?best[i][c-w]+v:-Infinity);});const chosen=[];for(let i=items.length,c=cap;i>0;i--)if(best[i][c]!==best[i-1][c]){chosen.unshift(i);c-=items[i-1][0];}return {value:best[items.length][cap],chosen};}

// ---------- greedy ----------
export function earliestFinish(intervals){const sorted=intervals.map((x,i)=>({s:x[0],f:x[1],i})).sort((a,b)=>a.f-b.f||a.s-b.s);const out=[];let last=-Infinity;for(const a of sorted)if(a.s>=last){out.push([a.s,a.f]);last=a.f;}return out;}
export function huffmanLengths(freq){let nodes=Object.entries(freq).map(([sym,f])=>({f,syms:[sym]}));const depth=Object.fromEntries(Object.keys(freq).map(s=>[s,0]));let cost=0;while(nodes.length>1){nodes.sort((a,b)=>a.f-b.f||a.syms[0].localeCompare(b.syms[0]));const [a,b]=nodes.splice(0,2);for(const s of [...a.syms,...b.syms])depth[s]++;cost+=a.f+b.f;nodes.push({f:a.f+b.f,syms:[...a.syms,...b.syms]});}return {lengths:depth,cost};}
export function fractionalKnapsack(items,cap){const order=items.map((x,i)=>({w:x[0],v:x[1],i})).sort((a,b)=>b.v/b.w-a.v/a.w||a.i-b.i);let left=cap,value=0;const taken=[];for(const it of order){if(left<=0)break;const w=Math.min(it.w,left);value+=it.v*w/it.w;left-=w;taken.push([it.i+1,w]);}return {value,taken};}

// ---------- graphs: BFS, MST, shortest paths ----------
export function bfsDistances(n,edges,s){const adj=Array.from({length:n},()=>[]);for(const [u,v] of edges){adj[u].push(v);adj[v].push(u);}adj.forEach(a=>a.sort((x,y)=>x-y));const d=Array(n).fill(Infinity),parent=Array(n).fill(null);d[s]=0;const q=[s];for(let i=0;i<q.length;i++)for(const v of adj[q[i]])if(d[v]===Infinity){d[v]=d[q[i]]+1;parent[v]=q[i];q.push(v);}return {distance:d,parent};}
export function kruskal(vertices,edges){const p=new Map(vertices.map(v=>[v,v])),find=v=>p.get(v)===v?v:find(p.get(v));const accepted=[];for(const e of [...edges].sort((a,b)=>a[2]-b[2])){const a=find(e[0]),b=find(e[1]);if(a!==b){p.set(a,b);accepted.push(e);}}return {accepted,weight:accepted.reduce((s,e)=>s+e[2],0)};}
export function prim(vertices,edges,root){const inTree=new Set([root]),order=[root],added=[];while(inTree.size<vertices.length){let best=null;for(const e of edges){const [u,v,w]=e;if(inTree.has(u)!==inTree.has(v)&&(!best||w<best[2]))best=e;}const nv=inTree.has(best[0])?best[1]:best[0];inTree.add(nv);order.push(nv);added.push(best);}return {order,added,weight:added.reduce((s,e)=>s+e[2],0)};}
export function dijkstra(vertices,edges,s){const d=new Map(vertices.map(v=>[v,Infinity])),done=new Set(),order=[];d.set(s,0);while(done.size<vertices.length){let u=null;for(const v of vertices)if(!done.has(v)&&(u===null||d.get(v)<d.get(u)))u=v;if(d.get(u)===Infinity)break;done.add(u);order.push(u);for(const [a,b,w] of edges)if(a===u&&d.get(u)+w<d.get(b))d.set(b,d.get(u)+w);}return {order,distance:Object.fromEntries(d)};}
export function bellmanFord(vertices,edges,s){const d=new Map(vertices.map(v=>[v,Infinity]));d.set(s,0);const passes=[];for(let i=1;i<vertices.length;i++){for(const [a,b,w] of edges)if(d.get(a)+w<d.get(b))d.set(b,d.get(a)+w);passes.push(Object.fromEntries(d));}const negativeCycle=edges.some(([a,b,w])=>d.get(a)+w<d.get(b));return {passes,distance:Object.fromEntries(d),negativeCycle};}
export function dagShortest(n,edges,s,topo){const d=Array(n).fill(Infinity);d[s]=0;for(const u of topo)for(const [a,b,w] of edges)if(a===u&&d[a]+w<d[b])d[b]=d[a]+w;return d;}
export function floydSteps(W,steps){let D=W.map(r=>[...r]);const out=[];for(let k=0;k<steps;k++){D=D.map((row,i)=>row.map((x,j)=>Math.min(x,D[i][k]+D[k][j])));out.push(D.map(r=>[...r]));}return out;}
export function johnsonWeights(n,edges){const h=Array(n).fill(0);for(let i=0;i<n;i++)for(const [a,b,w] of edges)if(h[a]+w<h[b])h[b]=h[a]+w;return {h,reweighted:edges.map(([a,b,w])=>[a,b,w+h[a]-h[b]])};}
export function isHamCycle(n,edges,order){if(order.length!==n||new Set(order).size!==n)return false;const has=(u,v)=>edges.some(([a,b])=>(a===u&&b===v)||(a===v&&b===u));return order.every((u,i)=>has(u,order[(i+1)%n]));}

// ---------- amortized, parallel ----------
export function counterFlips(m,bits=8){const a=Array(bits).fill(0);let total=0;for(let t=0;t<m;t++){let i=0;while(i<bits&&a[i]===1){a[i]=0;i++;total++;}if(i<bits){a[i]=1;total++;}}return total;}
export function tableInsertCosts(m){let size=0,num=0;const rows=[];for(let i=1;i<=m;i++){const before=2*num-size;let cost=1;if(num===size){cost+=num;size=size?2*size:1;}num++;const after=2*num-size;rows.push({i,cost,size,potential:after,amortized:cost+after-before});}return rows;}
export function multipopCost(ops){let stack=0,cost=0,pushes=0;for(const op of ops){if(op==='push'){stack++;cost++;pushes++;}else{const k=Math.min(op.multipop,stack);stack-=k;cost+=k;}}return {cost,pushes};}

// ---------- items ----------
const T=(id,topic,chapter,_unused,type,prompt,answer,extra={})=>({id,topic,chapter,type,prompt,answer,...extra});
const R=(id,topic,chapter,_unused,title,body,source)=>({id,topic,chapter,type:'R',title,body,source});
const fmtArr=a=>a.join(', ');

const F1=insertionSortStates([31,8,22,15,4]);
const S2=buildMaxHeap([11,26,8,30,19,4,21,15]),S3=extractMax(S2.heap,2),S4=lomutoPartition([14,3,27,9,20,6,17]),S6=countingSort([3,1,4,1,0,4,2],4),S7=radixPasses([512,204,733,128,671,340],3);
const H1=chainedTable([23,40,18,7,51,30,62],11),H2=linearProbeTable([23,40,18,7,51,30,62],11);
const B1tree=bstBuild([50,30,70,20,40,60,80,35]),B2=bstSuccessor(B1tree,40),B1=bstDeleteCLRS(bstBuild([50,30,70,20,40,60,80,35]),30);
const B3=rbInsertCases([12,7,15,3,5,1]),B5=ttInsertAll([30,10,50,20,40,60,70]);
const rbDef=SCENARIOS.rb[0],ttDef=SCENARIOS.tt[0];
function replayRB(sc,upto){let t=null;for(const k of sc.keys)t=rbInsert(t,k).root;let last=null;for(const d of sc.deletions.slice(0,upto)){last=redBlackDelete(t,d);t=last.root;}return {tree:t,last};}
function replayTT(sc,upto){let t=ttBuild(sc.keys).tree;const heightBefore=ttValidate(t).height;let last=null;for(const d of sc.deletions.slice(0,upto)){last=ttDiscard(t,d);t=last.tree;}return {tree:t,last,heightBefore};}
const B4=replayRB(rbDef,2).last,B6=replayTT(ttDef,1);
const A1=osTree([15,8,22,4,11,19,27,2,13]),A2int=[[3,8],[12,18],[20,27],[6,14],[30,33],[15,22],[24,29]],A2=intervalSearch(intervalTree(A2int),[22,23]);
const D1=rodCut([2,5,7,11,13,15],6),D2=matrixChainOrder([6,10,3,12,5]),D3=lcs('GATTACA','TAGACAT'),D4=knapsack01([[5,10],[4,40],[6,30],[3,50]],10);
const G1int=[[2,5],[1,3],[4,7],[3,9],[6,8],[8,12],[7,10],[11,13],[9,14]],G1=earliestFinish(G1int),G2=huffmanLengths({a:12,b:7,c:25,d:4,e:18,f:34}),G3=fractionalKnapsack([[10,55],[15,75],[8,40]],20);
const R1edges=[[0,1],[0,2],[1,3],[2,3],[3,4],[4,5],[2,6],[6,5]],R1=bfsDistances(7,R1edges,0);
const dfsDef=DFS_EXAMPLES[0],R2=dfsTrace(dfsDef.n,dfsDef.edges,{directed:true,start:dfsDef.start});
const dag=DFS_EXAMPLES.find(x=>x.id==='dag'),dagRun=dfsTrace(dag.n,dag.edges,{directed:true,start:dag.start}),R3=Array.from({length:dag.n},(_,v)=>v).sort((a,b)=>dagRun.finish[b]-dagRun.finish[a]);
const tail=STRUCTURE_EXAMPLES[0],R4=analyzeUndirected(tail.n,tail.edges),kite=STRUCTURE_EXAMPLES.find(x=>x.id==='kite'),R5=eulerTrace(kite.n,kite.edges);
export const MST_GRAPH={vertices:['a','b','c','d','e','f'],edges:[['a','b',4],['a','f',9],['b','c',7],['b','f',3],['c','d',2],['c','f',8],['d','e',6],['e','f',5],['c','e',10]]};
const P1=kruskal(MST_GRAPH.vertices,MST_GRAPH.edges),P2=prim(MST_GRAPH.vertices,MST_GRAPH.edges,'a');
export const W1_GRAPH={vertices:['s','a','b','c','d','t'],edges:[['s','a',4],['s','b',1],['b','a',2],['a','c',5],['b','d',9],['c','d',1],['c','t',3],['d','t',4]]};
export const W2_GRAPH={vertices:['s','a','b','c','d'],edges:[['a','d',9],['c','d',2],['a','c',5],['b','c',8],['b','a',-3],['s','a',6],['s','b',7]]};
export const W3_WEIGHTS=[3,2,4,6,1,1,2];
const W3edges=dag.edges.map((e,i)=>[e[0],e[1],W3_WEIGHTS[i]]),W3=dagShortest(dag.n,W3edges,0,R3);
const INF=Infinity;export const W4_MATRIX=[[0,4,9,INF],[INF,0,3,8],[INF,INF,0,2],[5,1,INF,0]];
const W4=floydSteps(W4_MATRIX,2);
export const W5_GRAPH={n:4,edges:[[0,1,2],[1,2,-1],[0,2,4],[2,3,3],[3,0,2],[1,3,5]]};
const W5=johnsonWeights(W5_GRAPH.n,W5_GRAPH.edges);
export const N1_GRAPH={n:5,edges:[[0,1],[1,2],[2,3],[3,4],[4,0],[0,2],[1,3]]};
const N3f=formulaExamples.default,N3g=reductionGraph(N3f.clauses),N3=selectedCompatible(N3g,N3f.assignment,N3f.preferredLiteralIndices);
const fg=figureGraphs.default,N4cover=[...Array(fg.labels.length).keys()].filter(v=>!fg.initialClique.includes(v));
const N5=evaluateSubsetSum(DEFAULT_ASSIGNMENT);
const X1=approxVertexCover(vertexCoverDefault.n,vertexCoverDefault.edges),X1opt=optimumCover(vertexCoverDefault.n,vertexCoverDefault.edges);
const X2=metricTsp(tspDefault.points),X3=setCover(setCoverDefault.universe,setCoverDefault.sets,setCoverDefault.preferredOrder);
const X4=approxSubsetSum(subsetSumDefault.values,subsetSumDefault.target,subsetSumDefault.epsilon),X4exact=exactSubsetSum(subsetSumDefault.values,subsetSumDefault.target),X4trim=trim(trimDefault.values,trimDefault.delta);
const Z2=tableInsertCosts(9),Z3ops=['push','push','push','push','push',{multipop:3},'push','push',{multipop:10},'push'],Z3=multipopCost(Z3ops);
const K1=Object.fromEntries([['a','(p → q) ∧ (q → ¬r) ∧ p ∧ r'],['b','(p ↔ q) ∨ (q ↔ r) ∨ (p ↔ r)'],['c','(p → q) → (¬q → r)']].map(([k,f])=>{const c=analyze(f).classification;return [k,{kind:c.kind,trueRows:c.trueRows}];}));
const K2=cnfSteps(parse('(p ↔ q) → r')),K3=negationSteps(NEGATION_PRESETS.find(x=>x.id==='bigo').f).at(-1).formula;
const K4=quantifierOrder(Array.from({length:4},(_,x)=>Array.from({length:4},(_,y)=>(x+y)%4===3)));
// Sets, relations and functions: original instances, values from site/visualizations/relations-engine.js.
const E1A=[1,2,3,4,5,6],E1R=relationFrom(E1A,(a,b)=>(a+b)%2===0),E1p=properties(E1A,E1R);
const E2R=relationFrom(E1A,(a,b)=>Math.abs(a-b)===2),E2p=properties(E1A,E2R);
const E3f=functionProperties([0,1,2,3,4,5,6,7],[0,1,2,3],Object.fromEntries([0,1,2,3,4,5,6,7].map(x=>[x,Math.floor(x/2)]))),E3g=functionProperties([0,1,2,3],[0,1,2,3,4,5,6,7],Object.fromEntries([0,1,2,3].map(x=>[x,2*x+1])));
const E4A=[1,2,3,6,9,18],E4R=relationFrom(E4A,(a,b)=>b%a===0),E4has=holder(E4A,E4R);
const E4inc=E4A.flatMap((a,i)=>E4A.slice(i+1).filter(b=>!E4has(a,b)&&!E4has(b,a)).map(b=>`{${a}, ${b}}`));
const U3=integralBounds('square',4,15),U4=ratioTail(2,'3/5',4);
const L1=prefixTrace(Array.from({length:16},(_,i)=>i%5+1));
const L6=listRank([3,6,1,5,2,4]),L7=costs(6);

/** Topics in material-progression order. */
export const TOPICS=[
 {id:'logic',title:'Logic for algorithms',chapter:'Logic for algorithms; CLRS Ch. 3 and §34.4',page:'visualizations/logic.html'},
 {id:'relations',title:'Sets, relations and functions',chapter:'CLRS App. B',page:'visualizations/sets-relations-functions.html'},
 {id:'foundations',title:'Foundations, growth and recurrences',chapter:'CLRS Ch. 1–4',page:'visualizations/foundations.html'},
 {id:'summations',title:'Summations and bounds',chapter:'CLRS App. A',page:'visualizations/summations.html'},
 {id:'probability',title:'Counting, probability and indicators',chapter:'CLRS App. C, Ch. 5',page:'visualizations/probability.html'},
 {id:'sorting',title:'Heaps, sorting and selection',chapter:'CLRS Ch. 6–9',page:'visualizations/heapsort.html'},
 {id:'hashing',title:'Hash tables',chapter:'CLRS Ch. 11',page:'visualizations/hashing.html'},
 {id:'trees',title:'Search trees and balanced trees',chapter:'CLRS Ch. 12, 13, 18',page:'visualizations/balanced-deletion.html'},
 {id:'augmented',title:'Augmented trees',chapter:'CLRS Ch. 14',page:'visualizations/augmented-trees.html'},
 {id:'dp',title:'Dynamic programming',chapter:'CLRS Ch. 15',page:'visualizations/dynamic-programming.html'},
 {id:'greedy',title:'Greedy algorithms',chapter:'CLRS Ch. 16',page:'visualizations/greedy.html'},
 {id:'mst',title:'Minimum spanning trees',chapter:'CLRS Ch. 23',page:'visualizations/mst.html'},
 {id:'amortized',title:'Amortized analysis',chapter:'CLRS Ch. 17',page:'visualizations/amortized.html'},
 {id:'graphs',title:'Graph search and structure',chapter:'CLRS Ch. 22',page:'visualizations/graph-structure.html'},
 {id:'paths',title:'Shortest paths',chapter:'CLRS Ch. 24–25',page:'visualizations/shortest-paths.html'},
 {id:'np',title:'NP-completeness',chapter:'CLRS Ch. 34',page:'visualizations/reductions-map.html'},
 {id:'approx',title:'Approximation algorithms',chapter:'CLRS Ch. 35',page:'visualizations/approximation-lab.html'},
 {id:'parallel',title:'Parallel algorithms and accelerators',chapter:'Parallel algorithms',page:'visualizations/parallel-algorithms.html'},
 {id:'prefix',title:'Prefix sums and list ranking',chapter:'Parallel algorithms',page:'visualizations/parallel-prefix.html'}
];

// Probability: original instances, values from the lesson engine (site/visualizations/probability-engine.js).
const C1={fixed:exactMoments('fixed',7),records:exactMoments('records',7)};
const C2=Object.fromEntries([['strings',true,true],['permutations',true,false],['combinations',false,false],['multisets',false,true]].map(([k,o,r])=>[k,Number(countSelections(10,3,o,r).count)]));
const C4prior=Q(1,50),C4hit=Q(19,20),C4false=Q(1,25),C4flag=add(mul(C4prior,C4hit),mul(sub(Q(1),C4prior),C4false)),C4=div(mul(C4prior,C4hit),C4flag);

export const ITEMS=[
 // Foundations
 T('F1','foundations','CLRS Ch. 2',null,'T','Insertion sort runs on 31, 8, 22, 15, 4. What is the array just after the key 15 has been inserted, and which part of the loop invariant does that state show?',
  {array:F1[2].array,sortedPrefix:F1[2].array.slice(0,4)},{explain:'Before each outer iteration, the prefix holds the elements originally in those positions, in sorted order. After inserting 15 the first four positions are '+fmtArr(F1[2].array.slice(0,4))+'; 4 has not been examined yet.',source:W('Insertion sort','Insertion_sort')}),
 T('F2','foundations','CLRS Ch. 3',null,'Q','Order these from slowest to fastest growing: n lg n, n^1.5, 2^((lg n)^2), n^2 / lg n, (lg n)^5.',
  orderByGrowth(['n lg n','n^1.5','2^((lg n)^2)','n^2 / lg n','(lg n)^5']),{explain:'Compare logarithms: with L = lg n they are 5 lg L, L + lg L, 1.5L, 2L − lg L and L².',source:W('Big O notation','Big_O_notation')}),
 T('F3','foundations','CLRS Ch. 4',null,'T','Use the master theorem on (a) T(n) = 3T(n/2) + n, (b) T(n) = 9T(n/3) + n², (c) T(n) = 3T(n/4) + n².',
  {a:masterTheorem(3,2,1),b:masterTheorem(9,3,2),c:masterTheorem(3,4,2)},{explain:'Compare f(n) with n^(log_b a): log₂3 ≈ 1.585 > 1 (case 1); log₃9 = 2 (case 2); log₄3 ≈ 0.79 < 2, and 3(n/4)² ≤ (3/16)n² satisfies regularity (case 3).',source:W('Master theorem (analysis of algorithms)','Master_theorem_(analysis_of_algorithms)')}),
 T('F4','foundations','CLRS Ch. 4',null,'T','Solve T(n) = T(n/2) + T(n/4) + n with a recursion tree.',
  {bound:'Θ(n)',levelRatio:3/4},{explain:'Level i costs at most (3/4)^i · n, a geometric series bounded by 4n; the root alone costs n.',source:W('Master theorem (analysis of algorithms)','Master_theorem_(analysis_of_algorithms)')}),
 T('F5','foundations','CLRS Ch. 4',null,'T','Solve T(n) = 3T(n/3) + n lg n. Why does the basic case 3 not apply?',
  masterTheorem(3,3,1,1),{explain:'n^(log₃3) = n, and n lg n is larger but not by a polynomial factor n^ε, so case 3 does not apply. The extended case 2 with k = 1 gives Θ(n lg² n), which substitution confirms.',source:W('Master theorem (analysis of algorithms)','Master_theorem_(analysis_of_algorithms)')}),
 // Summations
 T('U1','summations','CLRS App. A',null,'T','Evaluate Σ_{k=5}^{24} (4k − 3) and Σ_{k=1}^{12} k².',
  {linear:Number(arithmeticSum(5,24).mul(4).sub(3*20).n),squares:Number(squareSum(1,12).n)},{explain:'Linearity: 4·Σk − 3·(number of terms), with 20 terms and Σ_{k=5}^{24} k = 300 − 10 = 290. Squares: n(n+1)(2n+1)/6 at n = 12.',source:MCS}),
 T('U2','summations','CLRS App. A',null,'T','Evaluate Σ_{k=0}^{∞} (3/7)^k and Σ_{k=1}^{∞} k(3/7)^k.',
  {geometric:geometricSeries('3/7').toString(),differentiated:kxSeries('3/7').toString()},{explain:'|x| < 1, so 1/(1 − x) applies; differentiating the geometric series and multiplying by x gives x/(1 − x)².',source:MCS}),
 T('U3','summations','CLRS App. A',null,'T','k² is increasing for k ≥ 0. Bracket Σ_{k=4}^{15} k² between two integrals and compare with the exact sum.',
  {lower:Math.round(U3.lower),exact:U3.sum,upper:Math.round(U3.upper)},{explain:'For increasing f, ∫_{m−1}^{n} f ≤ Σ_{k=m}^{n} f(k) ≤ ∫_{m}^{n+1} f: here (15³ − 3³)/3 and (16³ − 4³)/3.',source:MCS}),
 T('U4','summations','CLRS App. A',null,'T','Let a_k = k²(3/5)^k. From which k₀ (the smallest) is a_{k+1}/a_k ≤ r < 1 for all k ≥ k₀ with r = a_{k₀+1}/a_{k₀}, and what does the ratio bound give for Σ_{k≥k₀} a_k?',
  {start:U4.firstStart,r:ratioTail(2,'3/5',U4.firstStart).r.toString(),tailBound:ratioTail(2,'3/5',U4.firstStart).tailBound.toString(),exactTail:ratioTail(2,'3/5',U4.firstStart).tailExact.toString()},{explain:'The ratio ((k+1)/k)²·(3/5) decreases in k and first drops below 1 at k = 4, where it is 15/16. Then a_k ≤ a_4·(15/16)^(k−4), so the tail is at most a_4/(1 − 15/16) = 16·a_4.',source:MCS}),
 R('U5','summations','CLRS App. A',null,'Integral approximation','If f is increasing on [m − 1, n + 1], then ∫_{m−1}^{n} f ≤ Σ_{k=m}^{n} f(k) ≤ ∫_{m}^{n+1} f; if f is decreasing, ∫_{m}^{n+1} f ≤ Σ ≤ ∫_{m−1}^{n} f. For 1/k this gives ln(n + 1) ≤ H_n ≤ 1 + ln n.',MCS),
 // Sorting, heaps, selection
 T('S1','sorting','CLRS Ch. 6',null,'Q','Is the array 42, 30, 37, 12, 28, 35, 9 a max-heap?',isMaxHeap([42,30,37,12,28,35,9]),{explain:'Check each parent at index i against children 2i+1 and 2i+2 (0-based): 42 ≥ 30, 37; 30 ≥ 12, 28; 37 ≥ 35, 9.',source:ODS('Chapter 10, Heaps')}),
 T('S2','sorting','CLRS Ch. 6',null,'T','Run BUILD-MAX-HEAP on 11, 26, 8, 30, 19, 4, 21, 15. List the swaps and the final array.',{heap:S2.heap,swaps:S2.swaps},{explain:'Sift down from the last internal node (index ⌊n/2⌋ − 1, 0-based) back to the root.',source:ODS('Chapter 10, Heaps')}),
 T('S3','sorting','CLRS Ch. 6',null,'T','Continue from S2: perform two EXTRACT-MAX operations. Which keys come out, and what heap remains?',S3,{explain:'Move the last element to the root and sift it down each time.',source:ODS('Chapter 10, Heaps')}),
 T('S4','sorting','CLRS Ch. 7',null,'T','Run the Lomuto PARTITION (pivot = last element) on 14, 3, 27, 9, 20, 6, 17, with array indices starting at 0. At which zero-based index does the pivot end up, and which position is that counting from the left?',{array:S4.array,pivot:S4.pivot,index:S4.index,position:'fifth'},{explain:'Indices start at 0. The pivot’s final index equals the number of other elements ≤ pivot: four keys (14, 3, 9 and 6) are ≤ 17, so the pivot ends at index 4 (fifth position).',source:W('Quicksort','Quicksort')}),
 R('S5','sorting','CLRS Ch. 7',null,'Randomized quicksort: expected comparisons','Assume the n keys are distinct, and name them in sorted order z₁ < ⋯ < zₙ. Then z_i and z_j (i < j) are compared at most once, and exactly when one of them is the first pivot chosen from z_i..z_j: probability 2/(j − i + 1). Summing over pairs gives O(n lg n) expected comparisons. The assumption is needed: with the partition rule that sends keys equal to the pivot to the left, n equal keys take n(n − 1)/2 comparisons whatever pivots are chosen.',W('Quicksort','Quicksort')),
 T('S6','sorting','CLRS Ch. 8',null,'T','Counting sort on 3, 1, 4, 1, 0, 4, 2 with k = 4. Give the cumulative count array and the output.',S6,{explain:'Scanning the input from right to left and placing each key at C[key], then decrementing, keeps equal keys in input order (stability).',source:W('Counting sort','Counting_sort')}),
 T('S7','sorting','CLRS Ch. 8',null,'T','LSD radix sort of 512, 204, 733, 128, 671, 340. Give the array after each digit pass.',S7,{explain:'Each pass is a stable sort on one digit, from least significant to most.',source:W('Radix sort','Radix_sort')}),
 R('S8','sorting','CLRS Ch. 8',null,'Comparison-sort lower bound','A comparison sort is a binary decision tree with at least n! reachable leaves, so its height is at least lg(n!) = Ω(n lg n).',W('Comparison sort','Comparison_sort')),
 T('S9','sorting','CLRS Ch. 9',null,'Q','What does SELECT(A, 3) return on 41, 7, 29, 13, 35, 2, 22, and what are the expected and worst-case times of RANDOMIZED-SELECT?',{value:selectIth([41,7,29,13,35,2,22],3),expected:'Θ(n)',worst:'Θ(n²)'},{explain:'The 3rd smallest is 13. Randomized partitioning recurses on one side only, giving expected linear time; the median-of-medians pivot (groups of 5) guarantees linear worst-case time.',source:W('Quickselect','Quickselect')}),
 // Hashing
 T('H1','hashing','CLRS Ch. 11',null,'T','Insert 23, 40, 18, 7, 51, 30, 62 into a chained table with 11 slots and h(k) = k mod 11 (new keys at the head of a chain). Which chain is longest?',{table:H1,longest:Math.max(...H1.map(c=>c.length))},{explain:'Five keys hash to slot 7, so a poor key set can defeat a good-looking table size.',source:ODS('Chapter 5, Hash Tables')}),
 T('H2','hashing','CLRS Ch. 11',null,'T','Insert the same keys with linear probing, h(k, i) = (k mod 11 + i) mod 11. Give the final table and probes per insertion.',H2,{explain:'The cluster starting at slot 7 wraps around to slots 0, 1 and 2.',source:W('Linear probing','Linear_probing')}),
 R('H3','hashing','CLRS Ch. 11',null,'Load factor and expected probes','With load factor α = n/m under simple uniform hashing: chaining costs Θ(1 + α) per search; open addressing under uniform hashing expects at most 1/(1 − α) probes for an unsuccessful search and (1/α) ln(1/(1 − α)) for a successful one.',W('Hash table','Hash_table')),
 // Trees
 T('B1','trees','CLRS Ch. 12',null,'T','Build a BST by inserting 50, 30, 70, 20, 40, 60, 80, 35, then delete 30. Which key replaces it, and what is the preorder afterwards?',{successor:B1.successor,preorder:preorder(B1.root)},{explain:'30 has two children, so its successor (the minimum of its right subtree) replaces it; that successor is not 30’s right child, so its own right child moves up first.',source:ODS('Chapter 6, Binary Trees')}),
 T('B2','trees','CLRS Ch. 12',null,'Q','In the tree from B1 (before deleting), what is the successor of 40?',B2,{explain:'40 has no right subtree, so climb until arriving from a left child: 40 → 30 → 50.',source:ODS('Chapter 6, Binary Trees')}),
 T('B3','trees','CLRS Ch. 13',null,'T','Insert 12, 7, 15, 3, 5, 1 into an empty red-black tree. Which fix-up cases occur at each insertion?',B3.log,{explain:'A red uncle is recoloured; a black uncle with an inside child is rotated to the outside case, then recoloured and rotated at the grandparent.',source:W('Red–black tree','Red%E2%80%93black_tree')}),
 T('B4','trees','CLRS Ch. 13',null,'T','On the Delete, repair, verify page, the red-black default scenario deletes 15 and then 10. Which fix-up cases does deleting 10 run?',B4.events.filter(e=>/fixup/.test(e)),{explain:'Deleting the black leaf 10 leaves an extra black on a NIL whose sibling is red (case 1); the new sibling has a red near child (case 3), then a red far child (case 4).',source:W('Red–black tree','Red%E2%80%93black_tree'),page:'visualizations/balanced-deletion.html'}),
 T('B5','trees','2–3 trees (CLRS Ch. 18)',null,'T','Insert 30, 10, 50, 20, 40, 60, 70 into an empty leaf-oriented 2–3 tree (keys only at the leaves; each internal node stores L, M, R, the largest key in its left, middle and right subtrees). When does an infringement force a split, and what are the final tree and its height in edges?',{log:B5.log,tree:ttLevels(B5.tree),height:ttValidate(B5.tree).height},{explain:'Each new leaf is absorbed as the left sibling of the smallest larger leaf, or as the right sibling of the maximum leaf. A parent left with 4 children is the infringement: a new left-parent takes its two leftmost children and is absorbed one level up. Inserting 20 splits the root, so a new root is made and the height grows from 1 to 2 edges; inserting 60 splits a depth-1 node, and the root takes a third child.',source:W('2–3 tree','2%E2%80%933_tree')}),
 T('B6','trees','2–3 trees (CLRS Ch. 18)',null,'T','On the Delete, repair, verify page, the 2–3 default scenario discards the leaf 50. Which repairs run, and what are the height in edges before and after, and the final tree?',{events:B6.last.events,heightBefore:B6.heightBefore,heightAfter:ttValidate(B6.tree).height,tree:ttLevels(B6.tree)},{explain:'Removing the leaf 50 leaves its parent with one child: the infringement. Every internal node is a 2-node, so no sibling has a child to lend; two merges carry the infringement up, and the root, left with a single child, is removed. The height drops from 3 to 2 edges.',source:W('2–3 tree','2%E2%80%933_tree'),page:'visualizations/balanced-deletion.html'}),
 // Augmented trees
 T('A1','augmented','CLRS Ch. 14',null,'T','Build an order-statistic BST by inserting 15, 8, 22, 4, 11, 19, 27, 2, 13 (sizes stored at each node). Find OS-SELECT(root, 4) and OS-RANK of 19.',{select4:osSelect(A1,4),rank19:osRank(A1,19)},{explain:'At each node, r = size(left) + 1 says where the node ranks in its subtree.',source:W('Order statistic tree','Order_statistic_tree')}),
 T('A2','augmented','CLRS Ch. 14',null,'T','Insert the intervals [3,8], [12,18], [20,27], [6,14], [30,33], [15,22], [24,29] into an interval tree (a BST on low endpoints, each node storing its subtree’s max high endpoint), in that order. Run INTERVAL-SEARCH for [22,23].',A2,{explain:'Go left only if the left subtree’s max ≥ the query’s low endpoint; otherwise go right. If the left max is that large and nothing on the left overlaps, nothing on the right can either.',source:W('Interval tree','Interval_tree')}),
 // DP
 T('D1','dp','CLRS Ch. 15',null,'T','Rod cutting with prices 2, 5, 7, 11, 13, 15 for lengths 1–6. What is the best revenue for a rod of length 6, and which cuts achieve it?',D1,{explain:'r_j = max over first piece i of (p_i + r_{j−i}); record the first piece to rebuild the cuts.',source:W('Dynamic programming','Dynamic_programming')}),
 T('D2','dp','CLRS Ch. 15',null,'T','Matrix-chain multiplication for dimensions 6×10, 10×3, 3×12, 12×5. Give the minimum number of scalar multiplications and the parenthesisation.',{cost:D2.cost,parenthesization:D2.parenthesization},{explain:'m[i,j] = min over k of m[i,k] + m[k+1,j] + p_{i−1}p_k p_j, filled by chain length.',source:W('Matrix chain multiplication','Matrix_chain_multiplication')}),
 T('D3','dp','CLRS Ch. 15',null,'T','Find the length of a longest common subsequence of GATTACA and TAGACAT, and one such subsequence.',D3,{explain:'c[i,j] = c[i−1,j−1] + 1 on a match, else max(c[i−1,j], c[i,j−1]); trace back from the corner.',source:W('Longest common subsequence','Longest_common_subsequence')}),
 T('D4','dp','CLRS Ch. 16 (0-1 knapsack)',null,'T','0-1 knapsack with capacity 10 and items (weight, value) = (5, 10), (4, 40), (6, 30), (3, 50). What is the best value, and which items?',D4,{explain:'best[i][c] = max(best[i−1][c], best[i−1][c − w_i] + v_i).',source:W('Knapsack problem','Knapsack_problem')}),
 R('D5','dp','CLRS Ch. 15',null,'The dynamic-programming recipe','Characterise an optimal solution’s structure (optimal substructure); write the value recursively; compute it bottom-up or top-down with memoisation, since subproblems overlap; record choices to rebuild a solution.',ERICKSON('Chapter 3, Dynamic Programming')),
 // Greedy
 T('G1','greedy','CLRS Ch. 16',null,'T','Select a largest set of compatible activities from [2,5), [1,3), [4,7), [3,9), [6,8), [8,12), [7,10), [11,13), [9,14) by always taking the compatible activity that finishes first.',G1,{explain:'Sort by finish time; take each activity that starts no earlier than the last chosen finish.',source:W('Activity selection problem','Activity_selection_problem')}),
 T('G2','greedy','CLRS Ch. 16',null,'T','Build a Huffman code for frequencies a:12, b:7, c:25, d:4, e:18, f:34. Give each codeword length and the total cost Σ f·length.',G2,{explain:'Repeatedly merge the two lowest frequencies; the total cost equals the sum of the merged weights.',source:W('Huffman coding','Huffman_coding')}),
 T('G3','greedy','CLRS Ch. 16',null,'Q','Fractional knapsack with capacity 20 and items (weight, value) = (10, 55), (15, 75), (8, 40). What is the best value?',G3,{explain:'Take items in decreasing value per unit weight (5.5, then 5 and 5) until full; only the last item may be split.',source:W('Continuous knapsack problem','Continuous_knapsack_problem')}),
 R('G4','greedy','CLRS Ch. 16',null,'Proving a greedy choice correct','Exchange argument: take any optimal solution; if it does not contain the greedy choice, swap one of its elements for the greedy choice without making it worse. Then show the remaining subproblem has optimal substructure.',ERICKSON('Chapter 4, Greedy Algorithms')),
 // Graphs
 T('R1','graphs','CLRS Ch. 22',null,'T','Run BFS from 0 on the undirected graph with edges 0–1, 0–2, 1–3, 2–3, 3–4, 4–5, 2–6, 6–5 (neighbours in increasing order). Give each distance.',R1.distance,{explain:'BFS discovers vertices in order of distance; each discovery edge is a shortest-path tree edge.',source:W('Breadth-first search','Breadth-first_search')}),
 T('R2','graphs','CLRS Ch. 22',null,'T','On the DFS stepper’s default digraph, give every vertex’s d/f and every edge’s class.',{discover:R2.discover,finish:R2.finish,edgeTypes:R2.edgeTypes},{explain:'Intervals nest or are disjoint; an edge’s class follows from the intervals of its endpoints.',source:ERICKSON('Chapter 6, Depth-First Search'),page:'visualizations/graph-structure.html'}),
 T('R3','graphs','CLRS Ch. 22',null,'T','For the stepper’s acyclic practice digraph, list the vertices by decreasing DFS finish time. Why is that a topological order?',R3,{explain:'With no back edges, every edge u → v has f[v] < f[u].',source:W('Topological sorting','Topological_sorting'),page:'visualizations/graph-structure.html'}),
 T('R4','graphs','CLRS Ch. 22',null,'Q','In the explorer’s default graph (triangle with a tail), which vertices are articulation points and which edges are bridges?',{articulation:R4.articulation,bridges:R4.bridgeIds.map(i=>tail.edges[i])},{explain:'A non-root v is an articulation point when some child u has low[u] ≥ d[v]; a tree edge is a bridge when low[child] > d[parent].',source:W('Biconnected component','Biconnected_component'),page:'visualizations/graph-structure.html'}),
 T('R5','graphs','CLRS Ch. 22',null,'Q','The square with one diagonal (edges 0–1, 1–2, 2–3, 3–0, 0–2): Euler tour, Euler trail, or neither? Between which vertices?',{kind:R5.kind,endpoints:R5.odd},{explain:'It is connected and exactly two vertices have odd degree, so there is a trail between them and no tour.',source:W('Eulerian path','Eulerian_path'),page:'visualizations/graph-structure.html'}),
 // MST
 T('P1','mst','CLRS Ch. 23',null,'T','Run Kruskal on vertices a–f with edges ab 4, af 9, bc 7, bf 3, cd 2, cf 8, de 6, ef 5, ce 10. In which order are edges accepted, and what is the MST weight?',{accepted:P1.accepted.map(e=>e[0]+e[1]),weight:P1.weight},{explain:'Process edges by increasing weight and accept an edge when its ends are in different components.',source:W('Kruskal\'s algorithm','Kruskal%27s_algorithm')}),
 T('P2','mst','CLRS Ch. 23',null,'T','Run Prim on the same graph from a. In which order do vertices join the tree?',{order:P2.order,weight:P2.weight},{explain:'Each step adds the lightest edge leaving the current tree.',source:W('Prim\'s algorithm','Prim%27s_algorithm')}),
 R('P3','mst','CLRS Ch. 23',null,'The cut property','For any cut (S, V − S) that respects the edges chosen so far, a light edge crossing the cut (one of minimum weight among crossing edges) is safe to add: some MST contains the chosen edges plus it.',ERICKSON('Chapter 7, Minimum Spanning Trees')),
 // Shortest paths
 T('W1','paths','CLRS Ch. 24',null,'T','Run Dijkstra from s on the digraph s→a 4, s→b 1, b→a 2, a→c 5, b→d 9, c→d 1, c→t 3, d→t 4. Give the extraction order and the final distances.',dijkstra(W1_GRAPH.vertices,W1_GRAPH.edges,'s'),{explain:'Extract the unfinished vertex with the smallest estimate and relax its outgoing edges.',source:W('Dijkstra\'s algorithm','Dijkstra%27s_algorithm')}),
 T('W2','paths','CLRS Ch. 24',null,'T','Run Bellman–Ford from s, relaxing the edges in the order a→d 9, c→d 2, a→c 5, b→c 8, b→a −3, s→a 6, s→b 7 in each pass. Give d after each pass. Is there a negative cycle?',bellmanFord(W2_GRAPH.vertices,W2_GRAPH.edges,'s'),{explain:'After pass i, every shortest path with at most i edges is correct; an extra pass that still relaxes would reveal a negative cycle.',source:W('Bellman–Ford algorithm','Bellman%E2%80%93Ford_algorithm')}),
 T('W3','paths','CLRS Ch. 24',null,'T','Give the acyclic practice digraph weights 0→1 3, 0→2 2, 1→3 4, 2→3 6, 3→4 1, 2→5 1, 5→4 2. Relax in topological order from 0. Give the distances.',W3,{explain:'Relaxing out-edges in topological order finalises each vertex before it is used: Θ(V + E).',source:W('Topological sorting','Topological_sorting')}),
 T('W4','paths','CLRS Ch. 25',null,'T','Floyd–Warshall on vertices 1–4 with edges 1→2 4, 1→3 9, 2→3 3, 2→4 8, 3→4 2, 4→1 5, 4→2 1. Give D(1) and D(2).',W4,{explain:'D(k)[i][j] = min(D(k−1)[i][j], D(k−1)[i][k] + D(k−1)[k][j]): the best path whose intermediate vertices are all in {1, …, k}.',source:W('Floyd–Warshall algorithm','Floyd%E2%80%93Warshall_algorithm')}),
 T('W5','paths','CLRS Ch. 25',null,'T','Johnson’s reweighting for vertices 1–4 with edges 1→2 2, 2→3 −1, 1→3 4, 3→4 3, 4→1 2, 2→4 5: give h (shortest distances from the added vertex q) and the reweighted edges.',{h:W5.h,reweighted:W5.reweighted},{explain:'ŵ(u,v) = w(u,v) + h(u) − h(v) ≥ 0 by the triangle inequality, and every u-to-v path changes by the same h(u) − h(v), so shortest paths are preserved.',source:W('Johnson\'s algorithm','Johnson%27s_algorithm')}),
 R('W6','paths','CLRS Ch. 24',null,'Relaxation properties','Triangle inequality δ(s,v) ≤ δ(s,u) + w(u,v); upper bound v.d ≥ δ(s,v) always; convergence: if u.d = δ(s,u) before relaxing (u,v) on a shortest path, then v.d = δ(s,v) afterwards; path relaxation: relaxing a shortest path’s edges in order gives the right distance, whatever else is relaxed in between.',ERICKSON('Chapter 8, Shortest Paths')),
 // NP-completeness
 T('N1','np','CLRS Ch. 34',null,'Q','A certificate for HAM-CYCLE is an ordering of the vertices. For the graph on 0–4 with edges 0–1, 1–2, 2–3, 3–4, 4–0, 0–2, 1–3, is 0, 2, 1, 3, 4 a valid certificate? How long does checking take?',{valid:isHamCycle(N1_GRAPH.n,N1_GRAPH.edges,[0,2,1,3,4]),time:'O(V + E) with adjacency lists, O(V) with an adjacency matrix'},{explain:'A polynomial-time verifier with a polynomial-size certificate is what puts HAM-CYCLE in NP.',source:W('NP-completeness','NP-completeness')}),
 T('N2','np','CLRS Ch. 34',null,'Q','To show a new problem B is NP-hard, which direction must the reduction go when A is known to be NP-complete?',{answer:'A ≤p B'},{choices:['A ≤p B','B ≤p A'],explain:'Solving B quickly would then solve A quickly. Reducing B to A only shows B is no harder than A.',source:ERICKSON('Chapter 12, NP-Hardness')}),
 T('N3','np','CLRS Ch. 34',null,'T','For the 3-CNF → CLIQUE page’s default formula with x₁ = 1, x₂ = 1, x₃ = 0, choose one true literal per clause. Which three literal-vertices form the clique?',{vertices:N3.map(i=>{const v=N3g.vertices[i];return 'C'+(v.clause+1)+': '+(v.positive?'':'¬')+'x'+(v.variable+1);})},{explain:'True literals in different clauses never contradict, so their vertices are pairwise adjacent.',source:W('Clique problem','Clique_problem'),page:'visualizations/clique-cover.html'}),
 T('N4','np','CLRS Ch. 34',null,'Q','On the Figure 34.15-style page’s default graph ('+fg.labels.length+' vertices) with clique {'+fg.initialClique.map(v=>fg.labels[v]).join(', ')+'}, which vertices form the corresponding vertex cover of the complement?',{cover:N4cover.map(v=>fg.labels[v])},{explain:'K is a clique in G exactly when V − K is a vertex cover of the complement: here '+fg.labels.length+' − '+fg.initialClique.length+' = '+N4cover.length+' vertices.',source:W('Vertex cover','Vertex_cover'),page:'visualizations/figure34-15.html'}),
 T('N5','np','CLRS Ch. 34',null,'T','On the subset-sum page’s default formula with x₁ = 1, x₂ = x₃ = 0, which numbers are selected, and why does each clause digit need slack?',{selected:N5.selectedLabels,clauseCounts:N5.clauseCounts},{explain:'Each clause digit gets one unit per true literal; slack numbers worth 1 and 2 top it up to 4, which works only if at least one literal is true.',source:W('Subset sum problem','Subset_sum_problem'),page:'visualizations/subset-sum.html'}),
 R('N6','np','CLRS Ch. 34',null,'The reduction chain','CIRCUIT-SAT ≤p SAT ≤p 3-CNF-SAT; 3-CNF-SAT ≤p CLIQUE ≤p VERTEX-COVER ≤p HAM-CYCLE ≤p TSP; 3-CNF-SAT ≤p SUBSET-SUM. Each arrow is a polynomial-time transformation that preserves yes/no answers.',ERICKSON('Chapter 12, NP-Hardness')),
 // Approximation
 T('X1','approx','CLRS Ch. 35',null,'T','APPROX-VERTEX-COVER on the vertex-cover page’s default graph, taking edges in their listed order. How large is the cover, and how does it compare with the optimum?',{cover:X1.cover.length,optimum:X1opt.length},{explain:'The picked edges form a maximal matching M; any cover needs |M| vertices, and the algorithm uses 2|M|.',source:W('Vertex cover','Vertex_cover'),page:'visualizations/vertex-cover.html'}),
 T('X2','approx','CLRS Ch. 35',null,'T','On the approximation lab’s 8-city default, compare the MST-preorder tour with the optimum.',{approx:+X2.approxCost.toFixed(2),optimum:+X2.optimum.toFixed(2),ratio:+X2.ratio.toFixed(3)},{explain:'Cost(tour) ≤ 2 · cost(MST) ≤ 2 · OPT by the triangle inequality.',source:W('Travelling salesman problem','Travelling_salesman_problem'),page:'visualizations/approximation-lab.html'}),
 T('X3','approx','CLRS Ch. 35',null,'T','Greedy set cover on the approximation lab’s default (12 elements, 6 sets). How many sets does greedy pick, and what is the optimum?',{greedy:X3.selected.length,picked:X3.selected.map(i=>'S'+(i+1)),optimum:3},{explain:'Greedy repeatedly takes the set covering the most uncovered elements: an H(max |S|) approximation.',source:W('Set cover problem','Set_cover_problem'),page:'visualizations/approximation-lab.html'}),
 T('X4','approx','CLRS Ch. 35',null,'T','On the approximation lab’s defaults: TRIM '+trimDefault.values.join(', ')+' with δ = '+trimDefault.delta+', and APPROX-SUBSET-SUM on '+subsetSumDefault.values.join(', ')+' with t = '+subsetSumDefault.target+' and ε = '+subsetSumDefault.epsilon+'.',{trimmed:X4trim,approx:X4.best,exact:X4exact},{explain:'Each list is trimmed by δ = ε/2n, so the result is within a factor (1 + ε) of the optimum while lists stay polynomially long.',source:W('Subset sum problem','Subset_sum_problem'),page:'visualizations/approximation-lab.html'}),
 R('X5','approx','CLRS Ch. 35',null,'Approximation ratios','APPROX-VERTEX-COVER: 2. Metric TSP by MST preorder: 2. Greedy set cover: H(max |S|) ≤ ln |X| + 1. APPROX-SUBSET-SUM: 1 + ε in time polynomial in n and 1/ε (a fully polynomial-time approximation scheme).',W('Approximation algorithm','Approximation_algorithm')),
 // Amortized
 T('Z1','amortized','CLRS Ch. 17',null,'T','A binary counter starts at 0 and is incremented 13 times. How many bit flips happen in total, and what bound do the aggregate and accounting methods give?',{flips:counterFlips(13),bound:2*13},{explain:'Bit i flips ⌊n/2^i⌋ times, so the total is below 2n. Accounting: charge 2 per increment, 1 to set a bit and 1 saved to clear it later.',source:W('Amortized analysis','Amortized_analysis'),page:'visualizations/amortized.html'}),
 T('Z2','amortized','CLRS Ch. 17',null,'T','A table starts empty, has size 1 after the first insertion and doubles when full. With Φ = 2·num − size, give each insertion’s actual and amortized cost for insertions 1–9.',Z2,{explain:'The amortized cost is actual + ΔΦ: 3 for every insertion after the first, even the expensive ones that copy the table.',source:W('Potential method','Potential_method'),page:'visualizations/amortized.html'}),
 T('Z3','amortized','CLRS Ch. 17',null,'Q','A stack runs PUSH ×5, MULTIPOP(3), PUSH ×2, MULTIPOP(10), PUSH. What is the total actual cost, and what bound does counting pushes give?',{cost:Z3.cost,bound:2*Z3.pushes},{explain:'Each element is popped at most once after being pushed, so total pops ≤ total pushes.',source:W('Amortized analysis','Amortized_analysis')}),
 // Parallel
 T('L1','parallel','Parallel algorithms',null,'T','The work-efficient (up-sweep/down-sweep) prefix sum on n = 16 values: how many additions, and how many rounds of depth?',{additions:L1.additionWork,depth:L1.depth},{explain:'The up-sweep and down-sweep each do n − 1 = 15 additions in lg n = 4 rounds; forming the inclusive output adds 16 more in one round: 46 additions, depth 2 lg n + 1 = 9.',source:W('Prefix sum','Prefix_sum'),page:'visualizations/parallel-algorithms.html'}),
 T('L2','parallel','Parallel algorithms',null,'Q','A computation has work W = 240 and depth (span) D = 12. Bound its running time on p = 8 processors with a greedy scheduler.',{lower:Math.max(240/8,12),upper:240/8+12},{explain:'max(W/p, D) ≤ T_p ≤ W/p + D (Brent).',source:W('Analysis of parallel algorithms','Analysis_of_parallel_algorithms'),page:'visualizations/parallel-algorithms.html'}),
 R('L3','parallel','Parallel algorithms',null,'PRAM memory models','EREW: no two processors read or write the same cell in a step. CREW: concurrent reads allowed, writes exclusive. CRCW: concurrent writes allowed, with a rule (common, arbitrary or priority) for which value wins.',W('Parallel RAM','Parallel_RAM')),
 R('L4','parallel','GPUs and TPUs',null,'Tiling and systolic arrays','Tiling a matrix product into b × b blocks loads each element from slow memory about n/b times instead of n, cutting traffic by a factor b. A k × k systolic array streams operands between neighbouring cells so each value fetched is reused k times; the output of an n × n product appears after about 3n − 2 steps.',W('Systolic array','Systolic_array')),
 // Prefix sums and list ranking
 T('L6','prefix','Parallel algorithms',null,'T','Positions 1–6 hold the list 3 → 6 → 1 → 5 → 2 → 4 (the tail 4 points to itself). Run pointer jumping with R(4) = 0 and every other R(i) = 1. Give R(1), …, R(6) after one round and after two rounds.',{afterOne:L6.rounds[1].R,afterTwo:L6.rounds[2].R},{explain:'After round j, R(i) = min(2^j, d(i)), where d(i) counts the nodes after i; S(i) jumps to the node that many places ahead. Two rounds already give the final ranks for every node with d(i) ≤ 4.',source:W('Pointer jumping','Pointer_jumping'),page:'visualizations/parallel-prefix.html'}),
 T('L7','prefix','Parallel algorithms',null,'Q','The balanced-tree prefix sum (copy, upsweep, downsweep) on n = 64 values: give W and T, the bound W/p + T on p = 8 processors, and the work of the doubling scan.',{work:L7.tree.work,time:L7.tree.time,bound:L7.tree.work/8+L7.tree.time,doublingWork:L7.doubling.work},{explain:'W = n + (n − 1) + (2n − 1) = 4n − 2 and T = 1 + log n + (log n + 1) = 2 log n + 2; the doubling scan does n + Σ (n − 2^j) = n log n + 1 operations.',source:W('Prefix sum','Prefix_sum'),page:'visualizations/parallel-prefix.html'}),
 R('L8','prefix','Parallel algorithms',null,'Prefix sums and list ranking','Balanced tree: upsweep B(h,i) := B(h−1,2i−1) ∗ B(h−1,2i), downsweep C(h,i) from C(h+1,·); W = 4n − 2, T = 2 log n + 2 for any associative ∗ (EREW with each downsweep round split in two). Doubling scan: log n + 1 rounds, n log n + 1 work. Pointer jumping ranks a list in ⌈log n⌉ + 1 rounds with O(n log n) work; O(n)-work, O(log n)-time ranking exists.',W('Prefix sum','Prefix_sum')),
 // Probability
 T('C1','probability','CLRS Ch. 5',null,'T','A permutation of 7 distinct items is chosen uniformly at random. Using indicator random variables, find the expected number of fixed points and the expected number of left-to-right maxima.',{fixedPoints:fmtQ(C1.fixed.mean),leftToRightMaxima:fmtQ(C1.records.mean)},{explain:'Position i is a fixed point with probability 1/7, so the fixed points have expectation 7·(1/7) = 1. Position i holds the largest of the first i values with probability 1/i, so the maxima have expectation H₇ = 363/140. Linearity needs no independence.',source:MCS,page:'visualizations/probability.html'}),
 T('C2','probability','CLRS App. C',null,'Q','Three items are chosen from 10 labelled items. Count the choices when (a) order matters and items may repeat, (b) order matters and they may not, (c) order does not matter and they may not, (d) order does not matter and they may.',C2,{explain:'10³ strings; 10·9·8 three-permutations; C(10, 3) subsets; C(12, 3) multisets.',source:MCS,page:'visualizations/probability.html'}),
 R('C3','probability','CLRS App. C, Ch. 5',null,'Indicators and independence','E[I{A}] = Pr{A}, and E[X + Y] = E[X] + E[Y] for any random variables, so the expectation of a count is the sum of the probabilities of its events. Events are mutually independent when every subcollection of two or more multiplies; pairwise independence (every two multiply) is weaker for three or more events. Variances of a sum add when the terms are pairwise independent.',MCS),
 T('C4','probability','CLRS App. C',null,'Q','A fraction 1/50 of parts is defective. An inspection flags a defective part with probability 19/20 and a good part with probability 1/25. What is Pr{defective | flagged}?',{answer:fmtQ(C4),flagged:fmtQ(C4flag)},{explain:'Bayes: Pr{D | F} = Pr{D}Pr{F | D}/Pr{F}, where Pr{F} = (1/50)(19/20) + (49/50)(1/25).',source:MCS,page:'visualizations/probability.html'}),
 // Logic (original formulas; answers computed by site/visualizations/logic-engine.js)
 T('K1','logic','Logic for algorithms',null,'T','Classify each formula as a tautology, a contradiction or contingent, and count its true rows: (a) (p → q) ∧ (q → ¬r) ∧ p ∧ r; (b) (p ↔ q) ∨ (q ↔ r) ∨ (p ↔ r); (c) (p → q) → (¬q → r).',K1,{explain:'Build the 8-row truth table of each formula. (a) forces p, then q, then ¬r, which clashes with r; (b) among three truth values two must agree; (c) is false only when p, q and r are all false.',source:MCS,page:'visualizations/logic.html'}),
 T('K2','logic','Logic for algorithms',null,'T','Convert (p ↔ q) → r to CNF by rewriting: eliminate ↔ and →, push ¬ inward, distribute ∨ over ∧ and simplify. How many clauses remain?',{cnf:K2.text,clauses:K2.clauses.length},{explain:'¬((¬p ∨ q) ∧ (¬q ∨ p)) ∨ r becomes (p ∧ ¬q) ∨ (q ∧ ¬p) ∨ r; distributing gives four clauses, two of which contain a complementary pair and are dropped.',source:MCS,page:'visualizations/logic.html#evaluator'}),
 T('K3','logic','CLRS Ch. 3',null,'Q','Write the negation of f = O(g), that is of ∃c>0 ∃n₀≥1 ∀n≥n₀ (0 ≤ f(n) ≤ c·g(n)), with ¬ pushed all the way in.',K3,{explain:'Each quantifier flips and keeps its bound, then De Morgan turns the conjunction into a disjunction of the complemented comparisons.',source:W('Big O notation','Big_O_notation'),page:'visualizations/logic.html#asymptotic'}),
 T('K4','logic','Logic for algorithms',null,'Q','On D = {0, 1, 2, 3}, let P(x, y) be “(x + y) mod 4 = 3”. Are ∀x ∃y P(x, y) and ∃y ∀x P(x, y) true? Give the witnesses for the first.',{forallExists:K4.forallExists.value,existsForall:K4.existsForall.value,witnesses:K4.forallExists.witnesses},{explain:'For each x the single witness is y = 3 − x, which changes with x; so no one column is true for every x.',source:MCS,page:'visualizations/logic.html#predicates'}),
 // Sets, relations and functions (original sets; answers computed by site/visualizations/relations-engine.js)
 T('E1','relations','CLRS App. B',null,'T','On A = {1, 2, 3, 4, 5, 6}, let R(a, b) hold when a + b is even. Which of reflexive, symmetric and transitive hold? If R is an equivalence relation, list its classes.',{reflexive:E1p.reflexive.holds,symmetric:E1p.symmetric.holds,transitive:E1p.transitive.holds,classes:equivalenceClasses(E1A,E1R)},{explain:'a + a = 2a is even; a + b = b + a; and if a + b and b + c are even, so is a + c = (a + b) + (b + c) − 2b. The two classes are the odd and the even numbers.',source:MCS,page:'visualizations/sets-relations-functions.html#equivalence'}),
 T('E2','relations','CLRS App. B',null,'T','On A = {1, 2, 3, 4, 5, 6}, let R(a, b) hold when |a − b| = 2. Which of reflexive, symmetric and transitive hold? Give the first counterexample to transitivity, scanning a, then b, then c in increasing order.',{reflexive:E2p.reflexive.holds,symmetric:E2p.symmetric.holds,transitive:E2p.transitive.holds,counterexample:describeRelation(E2R,E1A).transitive.replace(/^no: /,'')},{explain:'No element is 2 away from itself, so R is not reflexive, and |a − b| = |b − a| makes it symmetric. Transitivity applied to R(1, 3) and R(3, 1) would need R(1, 1).',source:MCS,page:'visualizations/sets-relations-functions.html#properties'}),
 T('E3','relations','CLRS App. B',null,'Q','Classify f: {0, …, 7} → {0, 1, 2, 3}, f(x) = ⌊x/2⌋, and g: {0, 1, 2, 3} → {0, …, 7}, g(x) = 2x + 1, as one-to-one, onto, both or neither.',{f:{injective:E3f.injective,surjective:E3f.surjective},g:{injective:E3g.injective,surjective:E3g.surjective}},{explain:'f(0) = f(1) = 0, so f is not one-to-one, but every b is f(2b), so f is onto. 2x + 1 = 2x′ + 1 forces x = x′, so g is one-to-one, but its values are odd, so it misses 0.',source:MCS,page:'visualizations/sets-relations-functions.html#functions'}),
 T('E4','relations','CLRS App. B',null,'Q','Is “a divides b” a partial order on the divisors {1, 2, 3, 6, 9, 18} of 18? List the pairs of elements that are incomparable.',{partialOrder:isPartialOrder(E4A,E4R),incomparable:E4inc},{explain:'It is reflexive (a = 1 · a), antisymmetric (a | b and b | a force a = b for positive integers) and transitive. Neither element divides the other for 2 and 3, for 2 and 9, and for 6 and 9.',source:MCS,page:'visualizations/sets-relations-functions.html#partial-orders'})
];
export const PLACEHOLDER={id:'L5',topic:'parallel',title:'Parallel algorithms: further topics',body:'More parallel-algorithm material will be added here.'};

/** Mastery checklist: "I can …" statements per topic, ticked on site/review.html (stored only in the browser). */
export const MASTERY=[
 ['logic','truth-tables','build a truth table, classify a formula as a tautology, a contradiction or contingent, and convert it to CNF.'],
 ['logic','implication','tell an implication from its converse and inverse, and use the contrapositive and De Morgan’s laws.'],
 ['logic','quantifiers','negate a quantified statement and explain why ∀x ∃y and ∃y ∀x differ.'],
 ['logic','proof-patterns','write f = O(g) and a loop invariant as quantified statements and choose a proof pattern for a claim.'],
 ['relations','sets','use union, intersection, difference and complement, De Morgan’s laws for sets, and the sizes of A × B and the power set.'],
 ['relations','properties','test a relation for reflexivity, symmetry and transitivity and give a counterexample when one fails.'],
 ['relations','equivalence','list the classes of an equivalence relation and explain why they partition the set.'],
 ['relations','orders-functions','recognise a partial order, and tell one-to-one, onto and bijective functions apart.'],
 ['foundations','loop-invariant','state the insertion-sort loop invariant and show initialisation, maintenance and termination.'],
 ['foundations','recurrences','solve divide-and-conquer recurrences with the master theorem, a recursion tree or substitution.'],
 ['summations','closed-forms','evaluate arithmetic, geometric, differentiated geometric, harmonic and telescoping sums in closed form.'],
 ['summations','bounds','bound a sum by induction with a named constant, by its largest term, by splitting, and by a ratio bound with a geometric tail.'],
 ['summations','integral','bracket a monotone sum between two integrals and use H_n = ln n + O(1) in a running-time bound.'],
 ['sorting','heaps','build a max-heap and run heapsort steps by hand.'],
 ['sorting','quicksort','partition an array and explain quicksort’s expected running time.'],
 ['sorting','linear-sorts','run counting sort and radix sort and explain why stability matters.'],
 ['sorting','selection','find the i-th smallest element and state the expected and worst-case costs of selection.'],
 ['hashing','tables','insert keys into a chained table and an open-addressing table.'],
 ['hashing','load-factor','state the expected search costs in terms of the load factor.'],
 ['trees','bst','search, find successors and delete from a BST, including the two-child case.'],
 ['trees','red-black','name the red-black insertion and deletion fix-up cases and apply them.'],
 ['trees','two-three','insert into and delete from a leaf-oriented 2–3 tree: absorb and split, then borrow, merge and root removal.'],
 ['augmented','order-statistics','run OS-SELECT and OS-RANK using subtree sizes.'],
 ['augmented','intervals','search an interval tree using each subtree’s maximum endpoint.'],
 ['dp','recurrence','write a dynamic-programming recurrence and fill its table in a valid order.'],
 ['dp','reconstruct','rebuild an optimal solution from recorded choices.'],
 ['greedy','activities','select activities by earliest finish time.'],
 ['greedy','huffman','build a Huffman code and compute its cost.'],
 ['greedy','exchange','justify a greedy choice with an exchange argument.'],
 ['graphs','search','run BFS and DFS, record discovery and finish times and classify DFS edges.'],
 ['graphs','structure','find articulation points and bridges from low values.'],
 ['graphs','euler','decide whether an Euler tour or trail exists and construct one.'],
 ['mst','algorithms','run Kruskal’s and Prim’s algorithms.'],
 ['mst','cut-property','state and apply the cut property.'],
 ['paths','single-source','run Dijkstra and Bellman–Ford and say when each applies.'],
 ['paths','all-pairs','run Floyd–Warshall stages and Johnson’s reweighting.'],
 ['np','in-np','show a problem is in NP with a certificate and a polynomial-time verifier.'],
 ['np','reductions','state the direction of an NP-hardness reduction and trace the standard reductions.'],
 ['approx','algorithms','run the vertex-cover, metric-TSP, set-cover and subset-sum approximations and state their ratios.'],
 ['amortized','methods','apply the aggregate, accounting and potential methods.'],
 ['parallel','work-span','compute work, span and Brent’s bound for a parallel algorithm.'],
 ['parallel','models','describe the PRAM memory models, matrix tiling and systolic arrays.'],
 ['prefix','tree-scan','run the balanced-tree prefix computation by hand and state its O(n) work and O(log n) time.'],
 ['prefix','pointer-jumping','rank a linked list by pointer jumping and explain why its O(n log n) work is not work-optimal.'],
 ['probability','counting','choose between strings, permutations, combinations and multisets, and bound C(n, k) between (n/k)^k and (en/k)^k.'],
 ['probability','independence','apply conditional probability and Bayes’s theorem, and give events that are pairwise but not mutually independent.'],
 ['probability','indicators','write a count as a sum of indicator random variables and find its expectation by linearity, without assuming independence.']
].map(([topic,key,text])=>({id:topic+'-'+key,topic,text:'I can '+text}));
