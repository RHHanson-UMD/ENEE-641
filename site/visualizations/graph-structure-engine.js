/** Original deterministic simple-undirected graph DFS and Euler engine.
 * Primary source: ENEE 641 instructor slides, Chapter 22 (lecture of October 15, 2026), slides 9–19.
 * Vertices 0..n-1; no self-loops or parallel edges; ties in ascending neighbor order.
 */
export function analyzeUndirected(n,edges) {
 if(!Number.isInteger(n)||n<0||n>100||!Array.isArray(edges))throw new RangeError('0<=n<=100 and edge array required');
 const seen=new Set(),adj=Array.from({length:n},()=>[]);
 edges.forEach((edge,id)=>{if(!Array.isArray(edge)||edge.length!==2||edge.some(v=>!Number.isInteger(v)||v<0||v>=n)||edge[0]===edge[1])throw new RangeError('Invalid undirected edge');
  const [u,v]=edge,key=[u,v].sort((a,b)=>a-b).join(':');if(seen.has(key))throw new RangeError('Parallel edge not supported');seen.add(key);
  adj[u].push({to:v,id});adj[v].push({to:u,id});});
 adj.forEach(list=>list.sort((a,b)=>a.to-b.to));
 const discover=Array(n).fill(0),finish=Array(n).fill(0),low=Array(n).fill(0),parent=Array(n).fill(-1),art=new Set(),bridges=[],components=[],trace=[],stack=[];let clock=0;
 function dfs(u,pEdge){discover[u]=low[u]=++clock;trace.push({event:'discover',vertex:u,time:clock});let children=0;
 for(const {to:v,id} of adj[u]){
  if(id===pEdge)continue;
  if(!discover[v]){
   children++;parent[v]=u;stack.push(id);dfs(v,id);low[u]=Math.min(low[u],low[v]);
   if(low[v]>=discover[u]){if(parent[u]!==-1||children>1)art.add(u);const comp=[];let popped;do{popped=stack.pop();comp.push(popped);}while(popped!==id);components.push(comp.sort((a,b)=>a-b));}
   if(low[v]>discover[u])bridges.push(id);
  }else if(discover[v]<discover[u]){low[u]=Math.min(low[u],discover[v]);stack.push(id);}
 }
 finish[u]=++clock;trace.push({event:'finish',vertex:u,time:clock,low:low[u]});
 }
 let groups=0;for(let v=0;v<n;v++)if(!discover[v]){groups++;dfs(v,-1);}
 bridges.sort((a,b)=>a-b);const articulation=[...art].sort((a,b)=>a-b);
 const degree=adj.map(a=>a.length),hasEven=degree.every(d=>d%2===0);
 const nonempty=degree.findIndex(d=>d>0);let connected=true;
 if(nonempty!==-1){const visited=Array(n).fill(false),q=[nonempty];visited[nonempty]=true;for(let i=0;i<q.length;i++)for(const {to:v} of adj[q[i]])if(!visited[v]){visited[v]=true;q.push(v);}connected=degree.every((d,v)=>d===0||visited[v]);}
 let euler=null;if(hasEven&&connected){if(edges.length===0)euler=[];else{const used=Array(edges.length).fill(false),cursor=Array(n).fill(0),walk=[nonempty],tour=[];
  while(walk.length){const u=walk.at(-1),list=adj[u];while(cursor[u]<list.length&&used[list[cursor[u]].id])cursor[u]++;if(cursor[u]===list.length){tour.push(u);walk.pop();}else{const edge=list[cursor[u]++];used[edge.id]=true;walk.push(edge.to);}}
  euler=tour.reverse();if(euler.length!==edges.length+1)throw Error('Euler construction incomplete');}}
 return {discover,finish,low,parent,articulation,bridgeIds:bridges,biconnectedEdgeComponents:components,degree,connectedNonisolated:connected,componentCount:groups,euler,trace};
}
export function analyzeDirectedDFS(n,edges) {
 if(!Number.isInteger(n)||n<0||n>100||!Array.isArray(edges)||edges.some(e=>!Array.isArray(e)||e.length!==2||e.some(v=>!Number.isInteger(v)||v<0||v>=n)))throw new RangeError('Invalid directed graph');
 const adj=Array.from({length:n},()=>[]);edges.forEach(([u,v],id)=>adj[u].push({v,id}));adj.forEach(a=>a.sort((x,y)=>x.v-y.v));
 const color=Array(n).fill(0),d=Array(n).fill(0),f=Array(n).fill(0),parent=Array(n).fill(-1),types=Array(edges.length).fill(null);let t=0;
 function dfs(u){color[u]=1;d[u]=++t;for(const {v,id} of adj[u]){if(color[v]===0){types[id]='tree';parent[v]=u;dfs(v);}else if(color[v]===1)types[id]='back';else types[id]=d[u]<d[v]?'forward':'cross';}color[u]=2;f[u]=++t;}
 for(let u=0;u<n;u++)if(!color[u])dfs(u);
 return {discover:d,finish:f,parent,edgeTypes:types,hasCycle:types.includes('back')};
}

/** Step-by-step DFS for the stepper on graph-structure.html.
 * Starts at `start`, then restarts from the lowest-numbered white vertex; neighbours are explored in ascending order.
 * Directed graphs classify every edge as tree, back, forward or cross. In an undirected graph each edge is classified
 * once, as tree or back, the first time it is explored; its second exploration is reported as already classified.
 * Simple graphs only: no self-loops, and no parallel edges (in an undirected graph, u-v and v-u are the same edge). */
export function dfsTrace(n,edges,{directed=true,start=0}={}){
 if(!Number.isInteger(n)||n<1||n>100||!Array.isArray(edges))throw new RangeError('1<=n<=100 and an edge array are required');
 if(!Number.isInteger(start)||start<0||start>=n)throw new RangeError('Start vertex out of range');
 const adj=Array.from({length:n},()=>[]),seen=new Set();
 edges.forEach((e,id)=>{
  if(!Array.isArray(e)||e.length!==2||e.some(v=>!Number.isInteger(v)||v<0||v>=n))throw new RangeError('Invalid edge '+JSON.stringify(e));
  const [u,v]=e;if(u===v)throw new RangeError('Self-loops are not supported');
  const key=directed?u+'>'+v:Math.min(u,v)+'-'+Math.max(u,v);if(seen.has(key))throw new RangeError('Parallel edge '+key+' is not supported');seen.add(key);
  adj[u].push({to:v,id});if(!directed)adj[v].push({to:u,id});
 });
 adj.forEach(a=>a.sort((x,y)=>x.to-y.to));
 const color=Array(n).fill('white'),d=Array(n).fill(0),f=Array(n).fill(0),parent=Array(n).fill(-1),types=Array(edges.length).fill(null),steps=[];let time=0;
 const record=(type,extra)=>steps.push({type,time,...extra,colors:[...color],types:[...types]});
 function visit(u,root){
  color[u]='gray';d[u]=++time;record('discover',{vertex:u,root});
  for(const {to:v,id} of adj[u]){
   if(types[id]!==null&&!directed){record('explore',{from:u,to:v,edge:id,edgeType:types[id],already:true});continue;}
   let t;
   if(color[v]==='white')t='tree';else if(color[v]==='gray')t='back';else t=d[u]<d[v]?'forward':'cross';
   types[id]=t;record('explore',{from:u,to:v,edge:id,edgeType:t,already:false});
   if(t==='tree'){parent[v]=u;visit(v,root);}
  }
  color[u]='black';f[u]=++time;record('finish',{vertex:u});
 }
 const order=[start,...Array.from({length:n},(_,i)=>i).filter(i=>i!==start)],roots=[];
 for(const s of order)if(color[s]==='white'){roots.push(s);visit(s,s);}
 return {discover:d,finish:f,parent,edgeTypes:types,roots,steps,directed};
}
