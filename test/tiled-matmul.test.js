import test from 'node:test';import assert from 'node:assert/strict';
import {tiledMatmulModel,multiplyByTiles,independentProduct} from '../site/visualizations/tiled-matmul-engine.js';
test('default n=1200: tile 240 vs 80 gives 9x fast storage, 240x vs 80x ideal fetches',()=>{
 const x=tiledMatmulModel(1200,240),y=tiledMatmulModel(1200,80);
 assert.equal(x.idealInputReadReduction,240);assert.equal(y.idealInputReadReduction,80);
 assert.equal(x.fastMemoryMin/y.fastMemoryMin,9);assert.equal(x.blockProducts,125);assert.equal(y.blockProducts,3375);
 assert.equal(x.innerProducts,1200**3);
});
test('cache grows with the square of the tile side: 5x the side needs 25x the storage',()=>{
 assert.equal(tiledMatmulModel(1200,600).fastMemoryMin/tiledMatmulModel(1200,120).fastMemoryMin,25);
 for(const b of [1,2,3,4,6,12])assert.equal(tiledMatmulModel(12,b).tiledInputReads,2*12**3/b);
});
test('original independent matrix oracle for varied tiles and negative entries',()=>{
 let seed=7;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed%13)-6};
 for(const n of [1,2,3,4,6,8]){const A=Array.from({length:n},()=>Array.from({length:n},rand)),B=Array.from({length:n},()=>Array.from({length:n},rand));
  for(let b=1;b<=n;b++)if(n%b===0){const x=multiplyByTiles(A,B,b);
    assert.deepEqual(x.matrix,independentProduct(A,B));
    assert.equal(x.steps.length,(n/b)**3);
    assert.deepEqual(x.steps.at(-1).matrix,x.matrix);
  }}
});
test('boundary and invalid model values',()=>{
 assert.equal(tiledMatmulModel(1,1).idealInputReadReduction,1);
 assert.throws(()=>tiledMatmulModel(1200,64),RangeError);
 assert.throws(()=>tiledMatmulModel(0,1),RangeError);
 assert.throws(()=>multiplyByTiles([[1,2]],[[1]],1),RangeError);
});
