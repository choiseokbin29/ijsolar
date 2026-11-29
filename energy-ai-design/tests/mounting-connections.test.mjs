import assert from 'node:assert/strict';
import fs from 'node:fs';
import {structurePlan} from '../web/structure-plan.mjs';
import {buildConnections,connectionBom,connectionRequest} from '../web/connections.mjs';
import {connectionPreviewParts} from '../web/connection-preview.mjs';
import {segments,dxf} from '../web/solar-five-models/models.mjs';
import {connectionDrawing} from '../web/connection-drawing.mjs';
import {estimateMaterials} from '../web/material-estimate.mjs';
const make=(settings={},gap=.02)=>structurePlan({points:[[0,0],[12,0],[12,12],[0,12]]},{width:1.304,length:2.384,gap,setback:.5,watts:730},{tiers:2,...settings}),cases=[];
for(const tilt of [0,15,30,60])for(const connectorJ2 of ['through','angle'])for(const fasteningMode of ['bolt','clamp']){
 const r=make({panelTilt:tilt,connectorJ2,fasteningMode}),m=buildConnections(r),clamps=m.joints.filter(j=>j.type==='J3'),bom=connectionBom(m),ends=clamps.filter(j=>j.bracket?.family==='end-clamp'),mids=clamps.filter(j=>j.bracket?.family==='mid-clamp');assert.equal(m.issues.length,0,JSON.stringify({tilt,connectorJ2,fasteningMode,issues:m.issues}));
 if(fasteningMode==='clamp'){
  const rows=r.structure.blocks.reduce((n,b)=>n+b.rows,0);assert.equal(ends.length,rows*4,'two ends on each support line');assert.equal(mids.length,r.structure.blocks.reduce((n,b)=>n+b.rows*2*(b.cols-1),0),'shared clamps counted once');
  assert.equal(ends.length+mids.length,clamps.length);assert.ok(clamps.every(j=>j.fasteners.length===1));assert.ok(clamps.every(j=>j.parts.filter(p=>p.kind==='panel-frame').every(p=>!p.holes.length)),'no drilling of panel frames');
  assert.ok(ends.every(j=>j.refs.length===2));assert.ok(mids.every(j=>j.refs.length===3));assert.equal(bom.filter(b=>b.kind==='엔드 클램프').reduce((n,b)=>n+b.count,0),ends.length);
  assert.ok(r.structure.members.filter(m=>m.kind==='rail').every(m=>m.roll_deg===tilt&&Math.abs((m.b[0]-m.a[0])-(m.support_b[0]-m.support_a[0]))<1e-9));assert.ok(estimateMaterials(r).clampKg>0);
 }else assert.equal(clamps.length,r.panels.length*4);
 if(connectorJ2==='angle'){assert.ok(m.joints.filter(j=>j.type==='J2').every(j=>j.bracket?.family==='c-rhs-angle'));assert.ok(estimateMaterials(r).mountingKg>0);}
 const preview=connectionPreviewParts(r);assert.ok(preview.every(p=>p.faces.flat(2).every(Number.isFinite)));for(const j of [m.joints.find(j=>j.type==='J2'),...ends.slice(0,1),...mids.slice(0,1)]){assert.ok(!connectionDrawing(j).includes('NaN'));if(fasteningMode==='clamp'&&connectorJ2==='angle'&&[0,30,60].includes(tilt))cases.push(connectionRequest(j));}
 assert.deepEqual(connectionBom(buildConnections(structuredClone(r))),bom);
}
const narrow=buildConnections(make({connectorJ2:'angle',baseSection:'각관 60 × 30 × 2.8T',fasteningMode:'clamp'}));assert.ok(narrow.issues.some(x=>x.includes('볼트 1개')));assert.ok(narrow.joints.filter(j=>j.type==='J2').every(j=>j.fasteners.length===3));
const gapBad=buildConnections(make({fasteningMode:'clamp'},.01));assert.ok(gapBad.issues.some(x=>x.includes('미드 클램프')));
const exported=make({fasteningMode:'clamp',connectorJ2:'angle'});for(const layer of ['END_CLAMP','MID_CLAMP','ANGLE_BRACKET']){assert.ok(segments(exported).some(x=>x.layer===layer));assert.ok(dxf(exported).includes(layer));}
const original=make({fasteningMode:'clamp',connectorJ2:'angle',j3Frame:40,railOffset:.3}),changed=make({...original.structure.cfg,tiers:4}),restored=make(original.structure.cfg);assert.equal(changed.structure.cfg.tiers,4);assert.deepEqual(connectionBom(buildConnections(restored)),connectionBom(buildConnections(original)));
const wider=buildConnections(make({fasteningMode:'clamp',j3Frame:40},.03));assert.equal(wider.joints.find(j=>j.bracket?.family==='mid-clamp').bracket.overall_width_mm,60);
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(cases));
console.log('PASS mounting integration: 16 mode/tilt combinations, shared clamp counts, no frame drilling, rolled rails, angle/narrow guard, material masses and restore');
