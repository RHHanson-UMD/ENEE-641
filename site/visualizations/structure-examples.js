/** Example graphs for the undirected explorer on graph-structure.html. All are this site's own. */
export const STRUCTURE_EXAMPLES=[
 {id:'tail',label:'Default (original): triangle with a tail',n:5,edges:[[0,1],[1,2],[2,0],[2,3],[3,4]],
  provenance:'Original example in the style of the articulation-point and bridge examples in ENEE 641 instructor slides, Chapter 22 (lecture of October 15, 2026): the cycle edges are safe, every tail edge is a bridge, and each vertex with a bridge leading on from it (2 and 3) is an articulation point.'},
 {id:'bowtie',label:'Practice: two triangles sharing a vertex',n:5,edges:[[0,1],[1,2],[2,0],[2,3],[3,4],[4,2]],
  provenance:'Original practice: an articulation point with no bridge; every degree is even, so an Euler tour exists.'},
 {id:'kite',label:'Practice: square with one diagonal (Euler trail)',n:4,edges:[[0,1],[1,2],[2,3],[3,0],[0,2]],
  provenance:'Original practice: no articulation point or bridge; exactly two vertices have odd degree, so there is an Euler trail between them but no Euler tour.'},
 {id:'cycle',label:'Practice: four-vertex cycle (Euler tour)',n:4,edges:[[0,1],[1,2],[2,3],[3,0]],
  provenance:'Original practice: a single cycle has no bridges and is its own Euler tour.'},
 {id:'disjoint',label:'Practice: two separate triangles (no single tour)',n:6,edges:[[0,1],[1,2],[2,0],[3,4],[4,5],[5,3]],
  provenance:'Original practice: every degree is even, but the edges lie in two separate pieces, so no single tour covers them.'}
];
