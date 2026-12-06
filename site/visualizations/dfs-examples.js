/** Example graphs for the DFS stepper on graph-structure.html. All are this site's own.
 * Edges are [u, v]; in a directed example that means u → v. `shows`/`lacks` are edge classes checked by the tests. */
export const DFS_EXAMPLES=[
 {id:'default',label:'Default (original digraph, all four edge classes)',n:7,directed:true,start:0,
  edges:[[0,1],[1,2],[2,0],[0,2],[0,3],[3,1],[3,4],[5,4],[5,6],[6,5]],
  provenance:'Original example in the style of the DFS lecture in ENEE 641 instructor slides, Chapter 22 (lecture of October 15, 2026): a seven-vertex digraph whose search from 0 meets tree, back, forward and cross edges, then restarts at 5.',
  shows:['tree','back','forward','cross']},
 {id:'undirected',label:'Practice: undirected (tree and back edges only)',n:6,directed:false,start:0,
  edges:[[0,1],[1,2],[2,0],[1,3],[3,4],[4,1],[4,5]],
  provenance:'Original practice: in an undirected graph every non-tree edge joins a vertex to an ancestor, so DFS finds only tree and back edges.',
  shows:['tree','back'],lacks:['forward','cross']},
 {id:'dag',label:'Practice: acyclic digraph (no back edges)',n:6,directed:true,start:0,
  edges:[[0,1],[0,2],[1,3],[2,3],[3,4],[2,5],[5,4]],
  provenance:'Original practice: a digraph is acyclic exactly when DFS finds no back edge; listing vertices by decreasing finish time then gives a topological order.',
  shows:['tree','cross'],lacks:['back']}
];
