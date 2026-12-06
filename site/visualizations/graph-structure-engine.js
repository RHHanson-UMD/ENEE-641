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

function pieces(n,edges,skipVertex,skipEdge){
 const adj=Array.from({length:n},()=>[]);edges.forEach(([u,v],id)=>{if(id===skipEdge||u===skipVertex||v===skipVertex)return;adj[u].push(v);adj[v].push(u);});
 const component=Array(n).fill(-1);let count=0;
 for(let s=0;s<n;s++){if(s===skipVertex||component[s]!==-1)continue;component[s]=count;const q=[s];for(let i=0;i<q.length;i++)for(const v of adj[q[i]])if(component[v]===-1){component[v]=count;q.push(v);}count++;}
 return {component,count};
}
/** What removing one vertex ({vertex}) or one edge ({edge}: an index into edges) does to an undirected graph, and the
 * low-link rule that predicts it. `component` labels the remaining connected pieces (-1 for a removed vertex). */
export function removalEffect(n,edges,target){
 const r=analyzeUndirected(n,edges);
 if(target?.vertex!==undefined){
  const v=target.vertex;if(!Number.isInteger(v)||v<0||v>=n)throw new RangeError('No such vertex');
  const after=pieces(n,edges,v,-1),disconnects=after.count>pieces(n,edges,-1,-1).count;
  const children=r.parent.map((p,u)=>p===v?u:-1).filter(u=>u>=0);
  const reason=r.parent[v]===-1?{rule:'root',children}:{rule:'nonroot',child:children.find(u=>r.low[u]>=r.discover[v])??null,discover:r.discover[v]};
  if(reason.child!==null&&reason.child!==undefined)reason.lowChild=r.low[reason.child];
  return {disconnects,component:after.component,reason,articulation:r.articulation.includes(v)};
 }
 const id=target?.edge;if(!Number.isInteger(id)||id<0||id>=edges.length)throw new RangeError('No such edge');
 const [a,b]=edges[id],after=pieces(n,edges,-1,id),disconnects=after.count>pieces(n,edges,-1,-1).count;
 const child=r.parent[b]===a?b:r.parent[a]===b?a:null;
 const reason=child===null?{rule:'nontree'}:{rule:'tree',child,parent:r.parent[child],lowChild:r.low[child],discoverParent:r.discover[r.parent[child]]};
 return {disconnects,component:after.component,reason,bridge:r.bridgeIds.includes(id)};
}
/** Hierholzer's construction, step by step. kind is 'tour' (connected, all degrees even), 'trail' (connected, exactly
 * two odd vertices; the route runs between them) or null. Each step either traverses an unused edge or, when the
 * current vertex has none left, moves it onto the finished route, which is built backwards and reversed at the end. */
export function eulerTrace(n,edges){
 const r=analyzeUndirected(n,edges),odd=r.degree.map((d,v)=>d%2?v:-1).filter(v=>v>=0);
 const kind=!r.connectedNonisolated?null:odd.length===0?'tour':odd.length===2?'trail':null;
 if(!kind)return {kind,odd,connected:r.connectedNonisolated,path:null,steps:[]};
 if(!edges.length)return {kind,odd,connected:true,path:[],steps:[]};
 const adj=Array.from({length:n},()=>[]);edges.forEach(([u,v],id)=>{adj[u].push({to:v,id});adj[v].push({to:u,id});});adj.forEach(a=>a.sort((x,y)=>x.to-y.to));
 const used=Array(edges.length).fill(false),cursor=Array(n).fill(0),start=kind==='trail'?odd[0]:r.degree.findIndex(d=>d>0),stack=[start],done=[],steps=[];
 while(stack.length){
  const u=stack.at(-1),list=adj[u];while(cursor[u]<list.length&&used[list[cursor[u]].id])cursor[u]++;
  if(cursor[u]===list.length){done.push(stack.pop());steps.push({action:'finish',vertex:u,stack:[...stack],done:[...done]});}
  else{const {to,id}=list[cursor[u]++];used[id]=true;stack.push(to);steps.push({action:'traverse',from:u,to,edge:id,stack:[...stack],done:[...done]});}
 }
 return {kind,odd,connected:true,start,path:done.reverse(),steps};
}
/** Checks a proposed traversal (a vertex list) against the graph: consecutive vertices must be joined by an unused
 * edge, and every edge must be used exactly once. Returns kind 'tour' (closed), 'trail' (open) or null, and a problem. */
export function checkEulerTraversal(n,edges,walk){
 analyzeUndirected(n,edges);
 if(!Array.isArray(walk)||walk.some(v=>!Number.isInteger(v)||v<0||v>=n))return {kind:null,problem:'Use vertex numbers 0–'+(n-1)+'.'};
 if(!edges.length)return walk.length<=1?{kind:'tour',problem:null}:{kind:null,problem:'The graph has no edges to traverse.'};
 if(walk.length<2)return {kind:null,problem:'List at least two vertices.'};
 const used=Array(edges.length).fill(false);
 for(let i=1;i<walk.length;i++){
  const a=walk[i-1],b=walk[i],ids=edges.map((e,id)=>(e[0]===a&&e[1]===b)||(e[0]===b&&e[1]===a)?id:-1).filter(id=>id>=0);
  if(!ids.length)return {kind:null,problem:`Step ${i}: ${a} and ${b} are not joined by an edge.`};
  const free=ids.find(id=>!used[id]);if(free===undefined)return {kind:null,problem:`Step ${i}: edge ${a}–${b} is used a second time.`};
  used[free]=true;
 }
 const missing=edges.filter((_,id)=>!used[id]);
 if(missing.length)return {kind:null,problem:'Edges never used: '+missing.map(e=>e.join('–')).join(', ')+'.'};
 return {kind:walk[0]===walk.at(-1)?'tour':'trail',problem:null};
}
