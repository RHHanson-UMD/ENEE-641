// Step controls for browser/steppers.spec.mjs. Each entry names a widget's Next and Previous buttons and, where the
// widget has one, the control that starts it over. The spec checks that Previous returns exactly the earlier
// display, that Next then reproduces the later one, and that after starting over the same steps replay to the same
// display. Every "Previous" button in site/visualizations/ must be listed here; the spec enforces that.
export const STEPPERS={
 'visualizations/balanced-deletion.html':[{setup:['#next-delete'],next:'#next-step',prev:'#prev-step',restart:null}] /* its steps exist only after a deletion */,
 'visualizations/dynamic-programming.html':[{next:'#chain-next',prev:'#chain-prev',restart:'#chain-reset'},{next:'#lcs-next',prev:'#lcs-prev',restart:'#lcs-reset'}],
 'visualizations/figure34-15.html':[{next:'#next',prev:'#previous',restart:'#reset'}],
 'visualizations/floyd-warshall.html':[{next:'#next',prev:'#prev',restart:'#reset'}],
 'visualizations/gpu-tpu-figures.html':[{next:'#sys-next',prev:'#sys-prev',restart:'#sys-reset'}],
 'visualizations/graph-structure.html':[{next:'#dfs-next',prev:'#dfs-prev',restart:'#dfs-reset'},{next:'#next',prev:'#prev',restart:'#reset'},{next:'#euler-next',prev:'#euler-prev',restart:null}],
 'visualizations/graph-traversal.html':[{next:'#next',prev:'#prev',restart:'#reset'}],
 'visualizations/heapsort.html':[{next:'#next',prev:'#prev',restart:'#reset'}],
 'visualizations/logic.html':[{next:'#ng-next',prev:'#ng-prev',restart:'#ng-reset'}],
 'visualizations/mst.html':[{next:'#next',prev:'#prev',restart:'#reset'}],
 'visualizations/parallel-algorithms.html':[{next:'#reduce-next',prev:'#reduce-prev',restart:'#reduce-reset'},{setup:['#scan summary','#scan-run'],next:'#scan-next',prev:'#scan-prev',restart:null}],
 'visualizations/parallel-prefix.html':[{next:'#tree-next',prev:'#tree-prev',restart:'#tree-reset'},{next:'#list-next',prev:'#list-prev',restart:'#list-reset'}],
 'visualizations/red-black-tree.html':[{next:'#next',prev:'#prev',restart:'#reset'}],
 'visualizations/reductions-map.html':[{next:'#next',prev:'#previous',restart:'#restart'}],
 'visualizations/shortest-paths.html':[{next:'#next',prev:'#prev',restart:'#reset'}],
 'visualizations/systolic-array.html':[{setup:['#model summary'],next:'#next',prev:'#prev',restart:'#reset'}],
 'visualizations/tiled-matmul.html':[{next:'#next',prev:'#prev',restart:'#reset'}],
 'visualizations/two-three-tree.html':[{next:'#next',prev:'#prev',restart:'#reset'},{setup:Array(9).fill('#next'),next:'#next-state',prev:'#prev-state',restart:null} /* insertion 9 of the default preset has three sub-states */],
};
