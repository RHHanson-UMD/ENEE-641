/** Original practice for the multiplicative reliability objective.
 * All examples are original.
 * All edge probabilities lie in [0,1]. Independence along a path is assumed.
 * Method: transform each probability r into the weight −log r (log base 2),
 * so a path's product becomes a sum, then run ordinary Dijkstra on those
 * non-negative weights. A probability of 0 becomes an infinite weight.
 */
const bits=p=>p===0?Infinity:p===1?0:-Math.log2(p);
export function reliablePath(vertices,edges,source,target) {
 if(!Array.isArray(vertices)||vertices.length<1||vertices.length>80||
    vertices.some(v=>typeof v!=='string'||v.length<1||v.length>30)||new Set(vertices).size!==vertices.length)
   throw new RangeError('Use 1–80 distinct vertex names');
 const index=new Map(vertices.map((v,i)=>[v,i]));
 if(!index.has(source)||!index.has(target)||!Array.isArray(edges)||edges.length>3000)
   throw new RangeError('Invalid source, target or edge count');
 const adj=vertices.map(()=>[]);
 for(const e of edges) {
  if(!Array.isArray(e)||e.length!==3||!index.has(e[0])||!index.has(e[1])||
     typeof e[2]!=='number'||!Number.isFinite(e[2])||e[2]<0||e[2]>1)
    throw new RangeError('Edges must be [from,to,reliability] with 0 ≤ reliability ≤ 1');
  adj[index.get(e[0])].push([index.get(e[1]),e[2],bits(e[2])]);
 }
 // d(v): current estimate of the transformed distance; Dijkstra on w' = −log r.
 const n=vertices.length,d=Array(n).fill(Infinity),done=Array(n).fill(false),prev=Array(n).fill(null),trace=[];
 const start=index.get(source),end=index.get(target);d[start]=0;
 const summary=()=>vertices.map((v,i)=>({vertex:v,distance:d[i],reliability:d[i]===Infinity?0:2**-d[i]}));
 for(let round=0;round<n;round++){
  let u=-1;
  for(let i=0;i<n;i++)if(!done[i]&&(u<0||d[i]<d[u]))u=i;
  if(u===-1||d[u]===Infinity)break;
  done[u]=true;trace.push({vertex:vertices[u],distance:d[u],reliability:2**-d[u]});
  for(const [v,r,w] of adj[u]){
   const candidate=d[u]+w;
   if(!done[v]&&candidate<d[v]){
     d[v]=candidate;prev[v]={parent:u,weight:r};
   }
  }
 }
 if(source===target)return {reliability:1,distance:0,path:[source],edges:[],trace,best:summary(),reachable:true};
 // A product-zero path is reachable even though its optimum is 0.
 const seen=new Set([start]),queue=[start];
 for(let h=0;h<queue.length;h++)for(const [v] of adj[queue[h]])if(!seen.has(v)){seen.add(v);queue.push(v);}
 if(!seen.has(end))return {reliability:null,distance:Infinity,path:[],edges:[],trace,best:summary(),reachable:false};
 if(d[end]===Infinity){
   const parent=new Map([[start,null]]);
   for(let h=0,items=[start];h<items.length;h++)for(const [v,r] of adj[items[h]])if(!parent.has(v)){parent.set(v,{from:items[h],weight:r});items.push(v);}
   const path=[vertices[end]],steps=[];let cur=end;
   while(cur!==start){const p=parent.get(cur);if(!p)throw Error('Missing zero-path predecessor');steps.push({from:vertices[p.from],to:vertices[cur],reliability:p.weight});cur=p.from;path.push(vertices[cur]);}
   return {reliability:0,distance:Infinity,path:path.reverse(),edges:steps.reverse(),trace,best:summary(),reachable:true};
 }
 const path=[vertices[end]],steps=[];let cur=end;
 while(cur!==start){const p=prev[cur];if(!p)throw Error('Missing positive-path predecessor');steps.push({from:vertices[p.parent],to:vertices[cur],reliability:p.weight});cur=p.parent;path.push(vertices[cur]);if(steps.length>n)throw Error('Unexpected predecessor cycle');}
 steps.reverse();
 // Report the product of the chosen edges exactly, rather than 2^(−d), to avoid rounding.
 const reliability=steps.reduce((x,e)=>x*e.reliability,1);
 return {reliability,distance:d[end],path:path.reverse(),edges:steps,trace,best:summary(),reachable:true};
}
export function logarithmicWeights(edges) {
 if(!Array.isArray(edges))throw new RangeError('Expected edge array');
 return edges.map(([u,v,p])=>{
   if(typeof p!=='number'||!Number.isFinite(p)||p<0||p>1)throw new RangeError('0 ≤ p ≤ 1 required');
   return [u,v,bits(p)];
 });
}
