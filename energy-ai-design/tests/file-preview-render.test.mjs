import assert from 'node:assert/strict';
import {previewProjection,previewViewport} from '../web/file-preview-render.mjs';
// Far above JS spread argument limits; every endpoint must contribute to bounds.
const lines=Array.from({length:300000},(_,i)=>({a:[i,-i,0],b:[i+1,-i-1,2]}));
const v=previewViewport({lines,texts:[{point:[-10,4,0]}]},previewProjection(false));assert.equal(v.pointCount,600001);assert.deepEqual(v.min,[-10,-4]);assert.deepEqual(v.max,[300000,300000]);assert.ok(v.to(lines.at(-1).b).every(Number.isFinite));
const rotated=previewViewport({lines:[{a:[0,0,0],b:[1,2,3]}]},previewProjection(true,0,0));assert.deepEqual(rotated.min,[0,-3]);assert.deepEqual(rotated.max,[1,0]);
assert.throws(()=>previewViewport({lines:[]},previewProjection(false)));assert.throws(()=>previewViewport({lines:[{a:[NaN,0,0],b:[0,0,0]}]},previewProjection(false)));
console.log('PASS 600001-point bounds, no argument spread, exact extents, rotation and invalid geometry');
