import assert from 'node:assert/strict';
import {splitRoofOutline,roofAssembly} from '../web/roof-precision.mjs';
import {structurePlan} from '../web/structure-plan.mjs';
const points=[[0,0],[30,0],[30,24],[18,24],[18,21],[12,21],[12,24],[0,24]],ridgeLine=[[3,10],[27,10]];
const {ridge}=splitRoofOutline(points,ridgeLine);
const {faces,surfaces}=roofAssembly({points,ridge,type:'gable',ridgeLine,tiltA:22,tiltB:12});
assert.deepEqual(ridge,[[0,10],[30,10]]);
assert.deepEqual(faces.map(f=>f.points.length),[8,4]);
assert.equal(surfaces.reduce((n,s)=>n+s.horizontalArea,0),702);
assert.ok(Math.abs(surfaces[0].worldPoints3[0][2]-surfaces[1].worldPoints3[0][2])<1e-9);
assert.throws(()=>splitRoofOutline(points,[[3,22],[27,22]]),/두 곳/);
for(const face of faces){const r=structurePlan(face,{width:1.304,length:2.384,watts:730,gap:.02,setback:.5},{mode:'direct',panelTilt:face.tilt,roofTilt:face.tilt,reverse:true,tiers:1});assert.ok(r.panels.length);console.log(face.name,face.tilt,r.panels.length);}
