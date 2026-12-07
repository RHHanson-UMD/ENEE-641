import test from 'node:test';
import assert from 'node:assert/strict';
import {distance,tourCost,metricTsp,setCover,trim,exactSubsetSum,approxSubsetSum} from '../site/visualizations/approximation-engine.js';
import {readFileSync} from "node:fs";
import {trimDefault,subsetSumDefault} from '../site/visualizations/ch35-default-examples.js';
test('metric TSP: square gives optimal tour and 2-approx bound',()=>{
 const r=metricTsp([[0,0],[2,0],[2,2],[0,2]]);
 assert.equal(r.mstCost,6);assert.equal(r.optimum,8);
 assert.equal(r.preorder.length,4);assert.equal(new Set(r.preorder).size,4);
 assert.ok(r.approxCost>=r.optimum-1e-9);assert.ok(r.approxCost<=2*r.optimum+1e-9);
});
test('metric TSP: triangles and varied coordinate examples respect guarantee',()=>{
 const examples=[[[0,0],[3,0],[0,4]],[[0,0],[1,2],[3,6],[9,4],[6,1]],[[0,0],[0,0],[2,1],[5,3]]];
 for(const p of examples){const r=metricTsp(p);assert.ok(r.mstCost<=r.optimum+1e-8);assert.ok(r.approxCost<=2*r.optimum+1e-8);}
});
test('set cover: known optimum and greedy feasibility',()=>{
 const r=setCover([1,2,3,4,5,6],[[1,2,3],[3,4],[4,5,6],[1,6]]);
 assert.equal(r.optimal.length,2);
 assert.ok(r.steps.length>=2);
 assert.deepEqual([...new Set(r.selected.flatMap(i=>[[1,2,3],[3,4],[4,5,6],[1,6]][i]))].sort(),[1,2,3,4,5,6]);
});
test('set cover: uncoverable universe rejects',()=>assert.throws(()=>setCover([1,2],[[1]])));
test('trim keeps exactly the values the delta rule selects on the default list',()=>assert.deepEqual(trim(trimDefault.values,trimDefault.delta),[20,23,30,40,46]));
test('default subset-sum example: independent optimum',()=>{
 const v=subsetSumDefault.values,t=subsetSumDefault.target;
 assert.deepEqual(v,[38,60,75,109,120]);assert.equal(t,293);assert.equal(subsetSumDefault.epsilon,0.25);
 assert.equal(exactSubsetSum(v,t),293);
 const r=approxSubsetSum(v,t,0.25);
 assert.equal(r.delta,0.025);
 assert.equal(r.best,282);assert.ok(r.best<=t);assert.ok(293/r.best<=1.25);
 // Entries TRIM drops at each step: the merged list (sums <= t) minus the kept list.
 let prev=[0];const removed=r.steps.map(({x,values})=>{const merged=[...new Set([...prev,...prev.map(y=>y+x)])].filter(y=>y<=t).sort((a,b)=>a-b);prev=values;return merged.filter(y=>!values.includes(y));});
 assert.deepEqual(removed,[[],[],[],[173],[184,222,233,289]]);
});
test('approximation lab: SUBSET-SUM controls start at the default example',()=>{
 const html=readFileSync(new URL('../site/visualizations/approximation-lab.html',import.meta.url),'utf8');
 assert.ok(html.includes('<option value="default">Default: '+subsetSumDefault.values.join(', ')+'; t = '+subsetSumDefault.target+'</option>'));
 assert.ok(html.includes('id="epsilon" type="range" min="0.05" max="1" step="0.05" value="'+subsetSumDefault.epsilon+'"><strong id="epsilon-label">'+subsetSumDefault.epsilon.toFixed(2)+'</strong>'));
 assert.match(html,/function subsetReset\(\)\{\$\('subset-data'\)\.value='default';\$\('epsilon'\)\.value=String\(subsetSumDefault\.epsilon\);subsetDraw\(\)\}/);
 assert.ok(html.includes("$('subset-reset').addEventListener('click',subsetReset)"));
});
test('subset-sum FPTAS: exhaustive oracle on small instances',()=>{
 const cases=[[2,3,5,7],[10,12,15,20],[6,8,11,14],[1,2,3,4,5],[30,35,41,57]];
 for(const v of cases)for(const t of [5,12,20,30,65,100])for(const eps of [0.1,0.25,0.4,1]){
  const exact=exactSubsetSum(v,t),r=approxSubsetSum(v,t,eps);
  assert.ok(r.best<=t);
  assert.ok(exact===0?r.best===0:exact/r.best<=1+eps+1e-9,JSON.stringify({v,t,eps,exact,r}));
 }
});
test('invalid epsilon rejected',()=>assert.throws(()=>approxSubsetSum([1,2],3,0)));
test("approximation lab: core order, then one collapsed Beyond the core section holding the other interactives",()=>{
 const html=readFileSync(new URL("../site/visualizations/approximation-lab.html",import.meta.url),"utf8");
 const at=s=>{const i=html.indexOf(s);assert.ok(i>=0,s);return i;};
 assert.ok(at("id=\"vertex-cover-core\"")<at("id=\"ratio\"")&&at("id=\"ratio\"")<at("id=\"tsp\"")&&at("id=\"tsp\"")<at("Theorem 35.2 (CLRS 3e)")&&at("Theorem 35.2 (CLRS 3e)")<at("<details id=\"beyond\""));
 const open=at("<details id=\"beyond\""),close=html.indexOf("</details>",open);
 assert.equal((html.match(/<details\b/g)||[]).length,1);assert.ok(!/<details[^>]*\bopen\b/.test(html));
 assert.match(html.slice(open,close),/<summary><h2>Beyond the core<\/h2><\/summary>/);
 for(const id of ["cover","set-next","subset","epsilon","trim-example"]){const i=at("id=\""+id+"\"");assert.ok(i>open&&i<close,id);}
 assert.ok(html.indexOf("<section",close)<0,"no section after Beyond the core");
});
