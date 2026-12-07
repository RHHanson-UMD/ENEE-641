// Per-figure checks, part D: the Chapter 35 default instances (styled on CLRS 3e Fig. 35.1 and Fig. 35.2).
// The instance data are copied here as inputs; every expected value is computed by the oracles below, not by site code.

// Fig. 35.1-style vertex cover instance: 7 vertices a..g, edges in the order APPROX-VERTEX-COVER takes them.
const VC_EDGES=[[0,1],[2,3],[4,5],[1,2],[1,6],[3,4],[5,6],[3,6]],VC_N=7;
/** APPROX-VERTEX-COVER: take each edge whose endpoints are both uncovered; return the cover and the matching. */
function approxCover(n,edges){const inC=new Set(),matching=[];for(const [u,v] of edges)if(!inC.has(u)&&!inC.has(v)){inC.add(u);inC.add(v);matching.push([u,v]);}return {size:inC.size,matching:matching.length};}
/** Minimum vertex cover by trying every subset. */
function optimumCover(n,edges){let best=n;for(let m=0;m<1<<n;m++){const k=popcount(m);if(k<best&&edges.every(([u,v])=>m>>u&1||m>>v&1))best=k;}return best;}
const popcount=m=>m.toString(2).replace(/0/g,'').length;
const VC=approxCover(VC_N,VC_EDGES),VC_OPT=optimumCover(VC_N,VC_EDGES); // 6 and 3: the factor 2 is attained

// Fig. 35.2-style metric TSP instance: eight cities a..h on an integer grid, Euclidean distances.
const PTS=[[0,1],[2,0],[1,3],[3,2],[5,1],[4,4],[2,4],[5,3]],LABELS='abcdefgh';
const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
/** Prim's MST rooted at city 0 (lowest index wins ties), then the preorder walk visiting children in index order. */
function approxTour(pts){
 const n=pts.length,key=Array(n).fill(Infinity),parent=Array(n).fill(-1),done=Array(n).fill(false);key[0]=0;let mst=0;
 for(let it=0;it<n;it++){let u=-1;for(let v=0;v<n;v++)if(!done[v]&&(u<0||key[v]<key[u]))u=v;done[u]=true;mst+=key[u];
  for(let v=0;v<n;v++)if(!done[v]&&d(pts[u],pts[v])<key[v]){key[v]=d(pts[u],pts[v]);parent[v]=u;}}
 const order=[],walk=u=>{order.push(u);for(let v=0;v<n;v++)if(parent[v]===u)walk(v);};walk(0);
 return {mst,order,cost:tourCost(pts,order)};
}
const tourCost=(pts,order)=>order.reduce((s,u,i)=>s+d(pts[u],pts[order[(i+1)%order.length]]),0);
/** Optimal tour cost by trying every order of cities 1..n−1 after city 0. */
function optimumTour(pts){let best=Infinity;const go=(pre,left)=>{if(!left.length){best=Math.min(best,tourCost(pts,[0,...pre]));return;}left.forEach((x,i)=>go([...pre,x],[...left.slice(0,i),...left.slice(i+1)]));};go([],pts.slice(1).map((_,i)=>i+1));return best;}
const TSP=approxTour(PTS),TSP_OPT=optimumTour(PTS);


// ---------- Counting, probability and indicators (CLRS 3e App. C, §5.2) ----------
// Own implementations: counts by listing tuples, moments by listing permutations, independence by counting cells.
const pdPerms=a=>a.length<2?[a]:a.flatMap((x,i)=>pdPerms([...a.slice(0,i),...a.slice(i+1)]).map(p=>[x,...p]));
const pdGcd=(a,b)=>b?pdGcd(b,a%b):a;
const pdFrac=(a,b)=>{const g=pdGcd(a,b);return b/g===1?String(a/g):`${a/g}/${b/g}`;};
const pdApprox=(a,b)=>{const g=pdGcd(a,b);return b/g===1?String(a/g):`${a/g}/${b/g} ≈ ${(a/b).toFixed(4)}`;};
/** Number of ordered k-tuples from n items without repetition, by listing them. */
function pdOrderedNoRep(n,k){let c=0;const go=(used,d)=>{if(d===k){c++;return;}for(let i=0;i<n;i++)if(!used.includes(i))go([...used,i],d+1);};go([],0);return c;}
/** Exact mean and variance (as display strings) of a permutation statistic, by listing all n! permutations. */
function pdMoments(n,f){
 const all=pdPerms(Array.from({length:n},(_,i)=>i+1)),N=all.length,s1=all.reduce((s,p)=>s+f(p),0),s2=all.reduce((s,p)=>s+f(p)**2,0);
 return {mean:pdApprox(s1,N),variance:pdApprox(s2*N-s1*s1,N*N)};
}
const pdRecords=p=>{let b=0,c=0;for(const v of p)if(v>b){b=v;c++;}return c;};
const PD_REC5=pdMoments(5,pdRecords),PD_FIX5=pdMoments(5,p=>p.filter((v,i)=>v===i+1).length);
/** Independence on the 4 × 4 "mutual" preset (rows 1–2, columns 1–2, odd rows), counted cell by cell. */
function pdGridTriple(){const A=(r,c)=>r<=2,B=(r,c)=>c<=2,C=(r,c)=>r%2===1;let a=0,b=0,cc=0,abc=0;
 for(let r=1;r<=4;r++)for(let c=1;c<=4;c++){a+=A(r,c);b+=B(r,c);cc+=C(r,c);abc+=A(r,c)&&B(r,c)&&C(r,c);}
 return {probs:`Pr{A} = ${pdFrac(a,16)}, Pr{B} = ${pdFrac(b,16)}, Pr{C} = ${pdFrac(cc,16)}`,triple:`Pr{A ∩ B ∩ C} = ${pdFrac(abc,16)}; product ${pdFrac(a*b*cc,16**3)}`};}
const PD_GRID=pdGridTriple();

export const ORACLES={VC,VC_OPT,TSP,TSP_OPT,PD_REC5,PD_FIX5,PD_GRID}; // for cross-checking only

export const FIGURES_D={
 'visualizations/vertex-cover.html':[{
  name:`Fig. 35.1-style default: approx cover ${VC.size} vs optimum ${VC_OPT}, ratio 2`,
  readouts:['#approx-size','#opt-size','#ratio','#verdict','#step-caption','#source-label'],
  input:[{select:'#example',value:'default'},{click:'#all'}],
  expect:{'#approx-size':String(VC.size),'#opt-size':String(VC_OPT),'#ratio':(VC.size/VC_OPT).toFixed(2),
   '#verdict':`Finished: cover valid = true. ${VC.size} ≤ 2 × ${VC_OPT}. The matching has ${VC.matching} edge(s).`},
  reset:[{click:'#reset-source'}],
 }],
 'visualizations/approximation-lab.html':[{
  name:`Fig. 35.2-style default: preorder tour ${TSP.cost.toFixed(1)} vs optimum ${TSP_OPT.toFixed(1)}`,
  readouts:['#tsp-output','#tsp-details','#tsp-provenance'],
  input:[{click:'#tsp-next',times:3}],
  expect:{'#tsp-output':'Step 3: compare H with the optimal tour H*.',
   '#tsp-details':`Preorder: ${TSP.order.map(i=>LABELS[i]).join(' → ')}. MST cost c(T) = ${TSP.mst.toFixed(1)}; preorder tour c(H) = ${TSP.cost.toFixed(1)}; optimum c(H*) = ${TSP_OPT.toFixed(1)}; ratio ${(TSP.cost/TSP_OPT).toFixed(3)}.`},
  reset:[{click:'#tsp-source'}],
 }],
 'visualizations/probability.html':[
  {
   name:`counting explorer: ordered selections of 4 from 9 without repetition = ${pdOrderedNoRep(9,4)}`,
   readouts:['#count-value','#count-model','#count-status'],
   input:[{fill:'#count-n',value:'9'},{fill:'#count-k',value:'4'},{select:'#count-order',value:'ordered'}],
   expect:{'#count-value':String(pdOrderedNoRep(9,4)),'#count-status':`n = 9, k = 4: ${pdOrderedNoRep(9,4)} k-permutations.`},
   reset:[{click:'#count-reset'}],
  },
  {
   name:`linearity lab: exact moments for n = 5, left-to-right maxima ${PD_REC5.mean}, fixed points ${PD_FIX5.mean}`,
   readouts:['#lab-exact','#lab-var'],
   input:[{fill:'#lab-n',value:'5'},{select:'#lab-stat',value:'records'}],
   expect:{'#lab-exact':PD_REC5.mean,'#lab-var':PD_REC5.variance},
   reset:[{click:'#lab-reset'}],
  },
  {
   name:'independence checker: the 4 × 4 preset is mutually independent',
   readouts:['#ind-probs','#ind-triple','#ind-verdict'],
   input:[{select:'#ind-preset',value:'mutual'}],
   expect:{'#ind-probs':PD_GRID.probs,'#ind-triple':PD_GRID.triple,'#ind-verdict':'Mutually independent: all three pairs and the triple factor.'},
   reset:[{click:'#ind-reset'}],
  },
  {
   name:'practice: a malformed answer is refused, and reset restores problem 1',
   readouts:['#practice-prompt','#practice-feedback'],
   input:[{click:'#practice-new'},{fill:'#practice-answer',value:'two'},{click:'#practice-check'}],
   expect:{'#practice-prompt':/^Problem 2: /,'#practice-feedback':'Enter an integer, a fraction such as 7/12, or a decimal.'},
   reset:[{click:'#practice-reset'}],
  },
 ],
};
