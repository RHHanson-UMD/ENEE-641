/**
 * Lesson order, foundations first: the single source of order for the index
 * (parts and chapter groups) and for the "Builds on / Next" links on lesson pages.
 * Regenerate with: node scripts/build-sequence.mjs
 * A part lists `lead` cards (lessons placed before its chapter groups), `chapters` (CLRS chapter groups) and
 * `cards` (lessons placed after them), in that order.
 */
export const PARTS=[
 {id:'part-foundations',title:'Part I: Foundations and analysis tools',lead:['logic.html'],chapters:[1,2,3,7,4,9],cards:['summations.html','probability.html']},
 {id:'part-sorting',title:'Part II: Sorting',chapters:[6,8]},
 {id:'part-data-structures',title:'Part III: Hashing and search trees',chapters:[11,12,13,18,14]},
 {id:'part-design',title:'Part IV: Design techniques',chapters:[15,16]},
 {id:'part-graphs',title:'Part V: Graph algorithms and amortized analysis',chapters:[23,17,22,24,25]},
 {id:'part-hardness',title:'Part VI: Hardness and approximation',chapters:[34,35]},
 {id:'part-parallel',title:'Part VII: Accelerators and parallel algorithms',cards:['tiled-matmul.html','gpu-tpu-figures.html','systolic-array.html','parallel-algorithms.html','parallel-prefix.html']},
];
export const REVIEWS={id:'part-reviews',title:'Reviews'};

/** Old lesson URLs kept as redirect stubs (old file → new file). They are not lessons and are not in the sequence. */
export const REDIRECTS={'gpu-slide-figures.html':'gpu-tpu-figures.html'};

/** Lesson order, foundations first. */
export const SEQUENCE=[
 ['logic.html','Logic for algorithms'],
 ['foundations.html','Foundations and recurrences'],
 ['summations.html','Summations and bounds'],
 ['probability.html','Counting, probability and indicators'],
 ['heapsort.html','Heaps and heapsort'],
 ['linear-sorting.html','Linear-time sorting'],
 ['hashing.html','Hash tables'],
 ['bst.html','Binary search trees'],
 ['red-black-tree.html','Red-black tree insertion'],
 ['two-three-tree.html','2–3 tree insertion'],
 ['balanced-deletion.html','Balanced-tree deletion'],
 ['augmented-trees.html','Augmented trees'],
 ['dynamic-programming.html','Dynamic programming'],
 ['greedy.html','Greedy algorithms'],
 ['mst.html','Minimum spanning trees'],
 ['amortized.html','Amortized analysis'],
 ['graph-traversal.html','BFS and topological order'],
 ['graph-structure.html','DFS, connectivity and Euler tours'],
 ['shortest-paths.html','Single-source shortest paths'],
 ['reliable-paths.html','Shortest-path transformations'],
 ['floyd-warshall.html','All-pairs shortest paths'],
 ['reductions-map.html','NP-completeness reduction map'],
 ['clique-cover.html','3-CNF-SAT to CLIQUE to VERTEX-COVER'],
 ['figure34-15.html','CLIQUE to VERTEX-COVER'],
 ['hamiltonian-figures.html','Vertex cover, Hamiltonian cycle and TSP'],
 ['ham-tsp.html','HAM-CYCLE to TSP'],
 ['subset-sum.html','3-CNF-SAT to SUBSET-SUM'],
 ['vertex-cover.html','Approximate vertex cover'],
 ['approximation-lab.html','Approximation algorithms lab'],
 ['tiled-matmul.html','Matrix tiling'],
 ['gpu-tpu-figures.html','GPU and TPU figures'],
 ['systolic-array.html','Systolic arrays'],
 ['parallel-algorithms.html','Parallel algorithms'],
 ['parallel-prefix.html','Prefix sums and list ranking'],
].map(([page,title])=>({page,title}));

/** Exam review linked from the lesson-sequence bar at the foot of these lessons. */
export const LESSON_REVIEWS={
 'foundations.html':1,'heapsort.html':1,'linear-sorting.html':1,'hashing.html':1,'bst.html':1,'balanced-deletion.html':1,
 'amortized.html':2,'graph-structure.html':2,'reliable-paths.html':2,'hamiltonian-figures.html':2,'tiled-matmul.html':2,
};

export const TOPIC_GROUPS=[
  {
    "id": "part-foundations",
    "title": "Part I: Foundations and analysis tools",
    "topics": [
      {
        "id": "logic-for-algorithms",
        "title": "Logic for algorithms",
        "href": "visualizations/logic.html",
        "description": "Truth tables, CNF and DNF, satisfiability, quantifiers and their order, negation and the proof patterns behind correctness arguments"
      },
      {
        "id": "algorithmic-reasoning",
        "title": "Algorithmic reasoning",
        "href": "visualizations/foundations.html#ram",
        "description": "Introduction, proof foundations and algorithmic methods"
      },
      {
        "id": "sorting-fundamentals",
        "title": "Sorting fundamentals",
        "href": "visualizations/foundations.html#merge",
        "description": "Merge sort recursion and correctness"
      },
      {
        "id": "asymptotic-analysis",
        "title": "Asymptotic analysis",
        "href": "visualizations/foundations.html#asymptotics",
        "description": "Growth of functions and careful complexity bounds"
      },
      {
        "id": "quicksort",
        "title": "Quicksort",
        "href": "visualizations/foundations.html#quick",
        "description": "Partition invariant and step trace"
      },
      {
        "id": "recurrences",
        "title": "Recurrences",
        "href": "visualizations/foundations.html#growth",
        "description": "Recursion tree, work by level and Master Theorem conditions"
      },
      {
        "id": "order-statistics",
        "title": "Order statistics",
        "href": "visualizations/foundations.html#select",
        "description": "Deterministic median-of-medians selection"
      },
      {
        "id": "summations",
        "title": "Summations and bounds",
        "href": "visualizations/summations.html",
        "description": "Closed forms, bounding a sum and the integral test, with computed figures"
      },
      {
        "id": "probability-and-indicators",
        "title": "Probability and indicator random variables",
        "href": "visualizations/probability.html",
        "description": "Counting rules, conditional probability and independence, expectation, and linearity with indicators"
      }
    ]
  },
  {
    "id": "part-sorting",
    "title": "Part II: Sorting",
    "topics": [
      {
        "id": "heapsort-and-heaps",
        "title": "Heapsort and heaps",
        "href": "visualizations/heapsort.html",
        "description": "Max-heap build, heapify, priority queue principles"
      },
      {
        "id": "linear-time-sorting",
        "title": "Linear-time sorting",
        "href": "visualizations/linear-sorting.html",
        "description": "Counting sort, stable radix sort and bucket sort"
      }
    ]
  },
  {
    "id": "part-data-structures",
    "title": "Part III: Hashing and search trees",
    "topics": [
      {
        "id": "hash-tables",
        "title": "Hash tables",
        "href": "visualizations/hashing.html",
        "description": "Chaining, probing and universal hashing"
      },
      {
        "id": "binary-search-trees",
        "title": "Binary search trees",
        "href": "visualizations/bst.html",
        "description": "BST operations, successor deletion and inorder traversal"
      },
      {
        "id": "insertion-amp-rotations",
        "title": "INSERTION &amp; ROTATIONS",
        "href": "visualizations/red-black-tree.html",
        "description": "Inspect recoloring, rotations and red-black invariants."
      },
      {
        "id": "deletion-with-invariant-verification",
        "title": "Red-black deletion (beyond the core)",
        "href": "visualizations/balanced-deletion.html",
        "description": "Red-black successor transplant, color fix-up and mirrored rotations."
      },
      {
        "id": "insertion-amp-splits",
        "title": "INSERTION &amp; SPLITS",
        "href": "visualizations/two-three-tree.html",
        "description": "Insert keys and follow promotions while verifying balance."
      },
      {
        "id": "deletion-with-invariant-verification-2",
        "title": "2–3-tree deletion",
        "href": "visualizations/balanced-deletion.html",
        "description": "2–3-tree borrow, merge, redistribution and root contraction."
      },
      {
        "id": "order-statistics-amp-interval-search",
        "title": "ORDER STATISTICS &amp; INTERVAL SEARCH",
        "href": "visualizations/augmented-trees.html",
        "description": "Trace rank selection and interval-overlap queries."
      }
    ]
  },
  {
    "id": "part-design",
    "title": "Part IV: Design techniques",
    "topics": [
      {
        "id": "matrix-chain-amp-lcs",
        "title": "MATRIX CHAIN &amp; LCS",
        "href": "visualizations/dynamic-programming.html",
        "description": "Compute tables, split points and subsequences."
      },
      {
        "id": "activity-selection-amp-huffman",
        "title": "ACTIVITY SELECTION &amp; HUFFMAN",
        "href": "visualizations/greedy.html",
        "description": "Explore scheduling and frequency-weighted prefix-code construction."
      }
    ]
  },
  {
    "id": "part-graphs",
    "title": "Part V: Graph algorithms and amortized analysis",
    "topics": [
      {
        "id": "kruskal-amp-prim",
        "title": "KRUSKAL &amp; PRIM",
        "href": "visualizations/mst.html",
        "description": "Follow selected edges, cut-property choices and minimum weights."
      },
      {
        "id": "amortized-analysis",
        "title": "Amortized analysis",
        "href": "visualizations/amortized.html",
        "description": "Track aggregate and per-operation work in dynamic array resizing (original example)."
      },
      {
        "id": "bfs-amp-topological-peeling",
        "title": "BFS &amp; TOPOLOGICAL PEELING",
        "href": "visualizations/graph-traversal.html",
        "description": "Inspect queues, distance layers and zero-indegree removal."
      },
      {
        "id": "dfs-articulation-bridges-and-euler",
        "title": "DFS, articulation, bridges and Euler",
        "href": "visualizations/graph-structure.html",
        "description": "Trace discovery and low-link values, identify cut vertices and bridges, and construct or refute Euler tours."
      },
      {
        "id": "bellman-ndash-ford-amp-dijkstra",
        "title": "BELLMAN&ndash;FORD &amp; DIJKSTRA",
        "href": "visualizations/shortest-paths.html",
        "description": "Step through relaxation and see how negative edges affect assumptions."
      },
      {
        "id": "products-to-sums",
        "title": "Products to sums",
        "href": "visualizations/reliable-paths.html",
        "description": "Turn a multiplicative path objective into an additive one, or adapt Dijkstra directly."
      },
      {
        "id": "floyd-ndash-warshall",
        "title": "FLOYD&ndash;WARSHALL",
        "href": "visualizations/floyd-warshall.html",
        "description": "Inspect updated distance matrices and reconstruct paths."
      }
    ]
  },
  {
    "id": "part-hardness",
    "title": "Part VI: Hardness and approximation",
    "topics": [
      {
        "id": "np-completeness-reduction-map",
        "title": "NP-COMPLETENESS REDUCTION MAP",
        "href": "visualizations/reductions-map.html",
        "description": "Trace polynomial-time reduction chains from CIRCUIT-SAT toward CLIQUE, TSP and SUBSET-SUM, or practice with new abstract DAGs."
      },
      {
        "id": "3-cnf-sat-rarr-clique-rarr-vertex-cover",
        "title": "3-CNF-SAT &rarr; CLIQUE &rarr; VERTEX-COVER",
        "href": "visualizations/clique-cover.html",
        "description": "Change truth assignments and see how graph witnesses correspond."
      },
      {
        "id": "clique-vertex-cover",
        "title": "CLIQUE → VERTEX-COVER",
        "href": "visualizations/figure34-15.html",
        "description": "Select clique vertices, construct the complementary graph, and verify an original seven-vertex example or practice graphs."
      },
      {
        "id": "edge-gadget",
        "title": "Edge gadget",
        "href": "visualizations/hamiltonian-figures.html#fig-3416",
        "description": "Inspect all 12 gadget vertices, crossing edges, and legal traversals."
      },
      {
        "id": "cover-to-hamiltonian-cycle",
        "title": "Cover to Hamiltonian cycle",
        "href": "visualizations/hamiltonian-figures.html#fig-3417",
        "description": "Choose a cover, build selector/gadget graph, and verify a Hamiltonian witness."
      },
      {
        "id": "weighted-tsp-tours",
        "title": "Weighted TSP tours",
        "href": "visualizations/hamiltonian-figures.html#fig-3418",
        "description": "Compare tours on an original four-city example against its minimum cost, 10."
      },
      {
        "id": "ham-cycle-rarr-tsp",
        "title": "HAM-CYCLE &rarr; TSP",
        "href": "visualizations/ham-tsp.html",
        "description": "Toggle edges to understand the zero-one TSP reduction."
      },
      {
        "id": "3-cnf-sat-to-subset-sum",
        "title": "3-CNF-SAT to SUBSET-SUM",
        "href": "visualizations/subset-sum.html",
        "description": "Change a satisfying assignment, choose slack numbers, and watch the seven target digits update."
      },
      {
        "id": "approx-vertex-cover",
        "title": "APPROX-VERTEX-COVER",
        "href": "visualizations/vertex-cover.html",
        "description": "Choose an uncovered edge, observe the maximal matching and compare the 2-approximation to an exact minimum cover."
      },
      {
        "id": "tsp-via-mst-preorder",
        "title": "TSP via MST preorder",
        "href": "visualizations/approximation-lab.html#tsp",
        "description": "Build an MST and compare preorder tour cost against optimal tour cost."
      },
      {
        "id": "greedy-set-cover",
        "title": "Greedy set cover",
        "href": "visualizations/approximation-lab.html#cover",
        "description": "Pick sets step by step and compare with an optimal cover."
      },
      {
        "id": "trim-candidate-sums",
        "title": "Trim candidate sums",
        "href": "visualizations/approximation-lab.html#subset",
        "description": "Adjust the trimming parameter and compare retained candidate lists."
      },
      {
        "id": "subset-sum-approximation",
        "title": "Subset-sum approximation",
        "href": "visualizations/approximation-lab.html#subset",
        "description": "Tune approximation accuracy and inspect intermediate candidate sums."
      }
    ]
  },
  {
    "id": "part-parallel",
    "title": "Part VII: Accelerators and parallel algorithms",
    "topics": [
      {
        "id": "gpu-tpu-algorithms-matrix-multiplication-tiling",
        "title": "GPU/TPU algorithms: matrix multiplication tiling",
        "href": "visualizations/tiled-matmul.html",
        "description": "Block size and cache-fetch reasoning: explore the numerical model and its assumptions."
      },
      {
        "id": "four-block-matmul-energy-and-systolic-flow",
        "title": "Four-block matmul, energy and systolic flow",
        "href": "visualizations/gpu-tpu-figures.html",
        "description": "Original diagrams of the four-block equations, the historical energy cost of data movement, and a preloaded-weight systolic example."
      },
      {
        "id": "output-stationary-systolic-matrix-multiplication",
        "title": "Output-stationary systolic matrix multiplication",
        "href": "visualizations/systolic-array.html",
        "description": "Watch independent multiply–accumulate operations through a matrix-product array. Different from the weight-stationary example on the figures page."
      },
      {
        "id": "pram-work-depth-and-prefix-sum-algorithms",
        "title": "PRAM, work–depth and prefix-sum algorithms",
        "href": "visualizations/parallel-algorithms.html",
        "description": "Summation in PRAM and work–depth form, the scheduling theorem round by round, processor bounds and parallel BFS, with a preview of inclusive scan and stable compaction, using original examples."
      },
      {
        "id": "parallel-prefix-sums-pointer-jumping-and-list-ranking",
        "title": "Parallel prefix sums, pointer jumping and list ranking",
        "href": "visualizations/parallel-prefix.html",
        "description": "Balanced-tree prefix sums with O(n) work and O(log n) time, the doubling scan, packing and segmented sums, list ranking by pointer jumping, and running times on p processors."
      }
    ]
  }
];

export const COURSE_NAV={brand:'ENEE 641 / Learning Lab',source:'https://github.com/RHHanson-UMD/ENEE-641',primary:[['Topics','index.html#topics'],['Study guide','study-guide.html'],['Resources','resources.html'],['Search','search.html']],tools:[['Mixed review','review.html'],['Reference sheet','reference.html'],['Mastery checks','mastery.html']]};
