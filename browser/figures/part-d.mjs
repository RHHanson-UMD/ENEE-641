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

export const ORACLES={VC,VC_OPT,TSP,TSP_OPT}; // for cross-checking only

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
};
