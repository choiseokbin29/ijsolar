import assert from 'node:assert/strict';
import {compatibleDrawing} from '../web/cad-compatible.mjs';
const x={schema:'energy-cad-exchange/1',units:'mm',entities:[{id:'P1',layer:'POST',type:'line',a_mm:[100,200,0],b_mm:[100,200,500]},{id:'PN1',layer:'PANEL',type:'polyline',points_mm:[[100,200,0],[1400,200,0],[1400,2500,0],[100,2500,0]]}]};
const out=compatibleDrawing(x);assert.ok(out.viewBox.every(Number.isFinite));assert.ok(out.viewBox[2]>1300);assert.ok(out.shapes.includes('cy="-200"'));assert.equal((out.shapes.match(/data-entity=/g)||[]).length,2);assert.ok(out.shapes.includes('data-layer="PANEL"'));
const injected=structuredClone(x);injected.entities[0].id='" onload="bad';assert.ok(!compatibleDrawing(injected).shapes.includes(' onload="bad'));
assert.throws(()=>compatibleDrawing({...x,units:'m'}));assert.throws(()=>compatibleDrawing({...x,entities:[]}));
console.log('PASS SVG view extents, north axis, layers, entity IDs, escaping and invalid model guards');
