/**
 * Lessons for CLRS 3e Chapter 34: the widget and VERTEX-COVER to HAM-CYCLE
 * construction (§34.5.3) and a weighted TSP tour (§34.5.4). The edge widget is the standard
 * construction; the default cover and tour instances are original examples in the style of those sections.
 * No copyrighted artwork; all drawing coordinates are supplied by the caller.
 */
const edgeKey=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const v=(id,side,i)=>id+':'+side+i;
export function widgetEdges(id='e0'){
 const e=[];for(const side of ['L','R'])for(let i=1;i<6;i++)e.push([v(id,side,i),v(id,side,i+1)]);
 for(const [a,b]of [['L1','R3'],['L3','R1'],['L4','R6'],['L6','R4']])e.push([id+':'+a,id+':'+b]);
 return e;
}
export function widgetPath(id='e0',start='L',full=true){
 if(!['L','R'].includes(start))throw new RangeError('Start on L or R');
 const opposite=start==='L'?'R':'L',nodes=[];
 if(!full){for(let i=1;i<=6;i++)nodes.push(v(id,start,i));return nodes;}
 for(let i=1;i<=3;i++)nodes.push(v(id,start,i));
 for(let i=1;i<=6;i++)nodes.push(v(id,opposite,i));
 for(let i=4;i<=6;i++)nodes.push(v(id,start,i));
 return nodes;
}
export function isVertexCover(vertices,edges,chosen){
 const set=new Set(chosen);return [...set].every(x=>vertices.includes(x))&&edges.every(([u,v])=>set.has(u)||set.has(v));
}
export const DEFAULT_COVER={vertices:['p','q','r','s','t'],edges:[['p','q'],['q','r'],['r','s'],['q','t']],cover:['q','r'],k:2,name:'Path p–q–r–s with pendant t on q',styleOf:'§34.5.3',provenance:'Original example in the style of CLRS 3e, §34.5.3'};
export const PRACTICE_COVERS=[
 {vertices:['a','b','c','d'],edges:[['a','b'],['b','c'],['c','d']],cover:['b','c'],k:2,name:'Path of four vertices'},
 {vertices:['a','b','c'],edges:[['a','b'],['b','c'],['a','c']],cover:['a','b'],k:2,name:'Triangle graph'}
];
export function buildCoverToHamiltonian({vertices,edges,k}){
 if(!Array.isArray(vertices)||new Set(vertices).size!==vertices.length||vertices.length<2||!Array.isArray(edges)||!Number.isInteger(k)||k<1||k>vertices.length)throw new RangeError('Invalid graph or selector count');
 const seen=new Set();edges.forEach(([u,w])=>{if(!vertices.includes(u)||!vertices.includes(w)||u===w||seen.has(edgeKey(u,w)))throw new RangeError('Invalid/duplicate edge');seen.add(edgeKey(u,w));});
 const vertexList=[],allEdges=[],groups=new Map();
 for(let i=0;i<edges.length;i++){
  const id='e'+i;for(const side of ['L','R'])for(let p=1;p<=6;p++)vertexList.push(v(id,side,p));
  allEdges.push(...widgetEdges(id));
 }
 const ends=(i,u)=>{const side=edges[i][0]===u?'L':'R';return [v('e'+i,side,1),v('e'+i,side,6)];};
 for(const u of vertices){const ids=[];edges.forEach((e,i)=>{if(e.includes(u))ids.push(i);});groups.set(u,ids);
  for(let i=0;i+1<ids.length;i++)allEdges.push([ends(ids[i],u)[1],ends(ids[i+1],u)[0]]);
 }
 for(let i=1;i<=k;i++){const selector='s'+i;vertexList.push(selector);for(const u of vertices){const ids=groups.get(u);if(!ids.length)continue;allEdges.push([selector,ends(ids[0],u)[0]],[selector,ends(ids.at(-1),u)[1]]);}}
 return {vertexList,edges:allEdges,groups,ends};
}
export function coverWitness(instance,selection){
 const {vertices,edges,k}=instance;const chosen=[...selection];if(chosen.length!==k||new Set(chosen).size!==k||!isVertexCover(vertices,edges,chosen))return {valid:false,reason:'Choose exactly k distinct covering vertices',cycle:[]};
 const reduction=buildCoverToHamiltonian(instance),picked=new Set(chosen),cycle=['s1'];
 for(let i=0;i<chosen.length;i++){
  const u=chosen[i],ids=reduction.groups.get(u);for(const id of ids){
   const side=edges[id][0]===u?'L':'R',other=edges[id][0]===u?edges[id][1]:edges[id][0];
   cycle.push(...widgetPath('e'+id,side,!picked.has(other)));
  }
  cycle.push('s'+(i===chosen.length-1?1:i+2));
 }
 return {valid:verifyHamiltonian(reduction,cycle),cycle,reduction};
}
export function verifyHamiltonian(graph,cycle){
 if(!Array.isArray(cycle)||cycle.length!==graph.vertexList.length+1||cycle[0]!==cycle.at(-1))return false;
 const set=new Set(cycle.slice(0,-1));if(set.size!==graph.vertexList.length||graph.vertexList.some(x=>!set.has(x)))return false;
 const e=new Set(graph.edges.map(([u,v])=>edgeKey(u,v)));
 return cycle.slice(1).every((p,i)=>e.has(edgeKey(cycle[i],p)));
}
export const DEFAULT_TSP={labels:['p','q','r','s'],edges:[['p','q',3],['q','r',2],['r','s',4],['s','p',2],['p','r',5],['q','s',1]],expectedOptimum:10,name:'Four cities, optimum uses a diagonal',styleOf:'§34.5.4',provenance:'Original example in the style of CLRS 3e, §34.5.4'};
export const PRACTICE_TSP=[
 {labels:['a','b','c','d'],edges:[['a','b',2],['b','c',3],['c','d',2],['d','a',3],['a','c',5],['b','d',5]],name:'Square with costly diagonals'},
 {labels:['a','b','c','d'],edges:[['a','b',1],['b','c',1],['c','d',1],['d','a',10],['a','c',2],['b','d',2]],name:'Uneven complete graph'}
];
export function tourCost(example,order){
 const labels=example.labels;if(!Array.isArray(order)||order.length!==labels.length||new Set(order).size!==labels.length||order.some(x=>!labels.includes(x)))throw new RangeError('Visit every city once');
 const weights=new Map(example.edges.map(([u,v,w])=>[edgeKey(u,v),w]));let cost=0;
 for(let i=0;i<order.length;i++){const weight=weights.get(edgeKey(order[i],order[(i+1)%order.length]));if(weight===undefined)throw new RangeError('Incomplete travel cost graph');cost+=weight;}
 return cost;
}
export function tspOptimum(example){
 const [start,...others]=example.labels;const all=[];
 function gen(prefix,unused){if(!unused.length){all.push({order:[start,...prefix],cost:tourCost(example,[start,...prefix])});return;}for(let i=0;i<unused.length;i++)gen([...prefix,unused[i]],[...unused.slice(0,i),...unused.slice(i+1)]);}
 gen([],others);all.sort((x,y)=>x.cost-y.cost);return {best:all[0],tours:all};
}

/**
 * Original practice scenarios for the §34.5.3 widget, built on the two practice graphs of the
 * cover-construction explorer. Each names one edge (u,v) of a graph and a selection of vertices; the gadget's
 * left side belongs to u and its right side to v.
 */
export const WIDGET_PRACTICE=[
 {id:'path',name:'Practice: path a–b–c–d, cover {b, c}, gadget of edge (a, b)',graph:PRACTICE_COVERS[0],edge:['a','b'],cover:['b','c']},
 {id:'triangle',name:'Practice: triangle a, b, c, cover {a, b}, gadget of edge (a, b)',graph:PRACTICE_COVERS[1],edge:['a','b'],cover:['a','b']},
 {id:'boundary',name:'Boundary: triangle a, b, c, selection {a}, gadget of edge (b, c)',graph:PRACTICE_COVERS[1],edge:['b','c'],cover:['a']}
];
/**
 * How a cycle built from a selection must pass the gadget of edge (u,v): once through all 12 vertices from
 * the side of the one selected endpoint, twice (each side's 6 vertices) when both are selected, or not at
 * all when neither is, in which case the edge is uncovered and its gadget cannot lie on the cycle.
 */
export function widgetRequirement([u,w],selection,id='e0'){
 const chosen=new Set(selection),a=chosen.has(u),b=chosen.has(w);
 if(a&&b)return {kind:'both',paths:[widgetPath(id,'L',false),widgetPath(id,'R',false)]};
 if(a)return {kind:'u',paths:[widgetPath(id,'L',true)]};
 if(b)return {kind:'v',paths:[widgetPath(id,'R',true)]};
 return {kind:'none',paths:[]};
}
