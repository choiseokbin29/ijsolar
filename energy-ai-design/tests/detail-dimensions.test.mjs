import assert from 'node:assert/strict';
import fs from 'node:fs';
import {structurePlan} from '../web/structure-plan.mjs';
import {buildConnections} from '../web/connections.mjs';
import {detailedMembers,connectionPartDimensions,partDimensions,holeTableRows} from '../web/detail-dimensions.mjs';
import {dimensionSheetSvg,dimensionSheetDxf} from '../web/dimension-sheet.mjs';
const options={width:1.304,length:2.384,gap:.02,setback:.5,watts:730},roof={points:[[0,0],[12,0],[12,12],[0,12]]},make=cfg=>structurePlan(roof,options,{tiers:2,connectorJ2:'angle',fasteningMode:'clamp',...cfg}),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
for(const panelTilt of [0,15,30,60]){
 const r=make({panelTilt}),model=buildConnections(r),members=detailedMembers(r,model);assert.equal(members.length,r.structure.posts.length+r.structure.members.length);
 const front=members.find(d=>d.position==='앞기둥'),back=members.find(d=>d.position==='뒤기둥');near(front.length_mm,500);if(panelTilt)assert.ok(back.length_mm>front.length_mm);assert.equal(front.thickness_mm,2.8);
 for(const d of members){assert.equal(d.units,'mm');assert.ok(d.holes.every(h=>h.local_mm.every(Number.isFinite)));assert.ok(d.holes.every(h=>h.local_mm[0]>=-1e-5&&h.local_mm[0]<=d.length_mm+1e-5));}
 const end=connectionPartDimensions(model.joints.find(j=>j.bracket?.family==='end-clamp'))[0],mid=connectionPartDimensions(model.joints.find(j=>j.bracket?.family==='mid-clamp'))[0],angle=connectionPartDimensions(model.joints.find(j=>j.bracket?.family==='c-rhs-angle'))[0];
 near(end.length_mm,50);near(end.width_mm,44);near(end.height_mm,39);near(end.thickness_mm,4);near(end.holes[0].edge_coordinates_mm[0],25);near(end.holes[0].edge_coordinates_mm[1],31.5);assert.equal(end.holes[0].edge_coordinates_mm[2],null);
 near(mid.width_mm,50);near(mid.holes[0].edge_coordinates_mm[1],25);assert.equal(mid.holes[0].through_axis,'V');
 assert.deepEqual(angle.holes.map(h=>h.edge_coordinates_mm[0]),[15,45,15,45]);for(const h of angle.holes.slice(0,2)){assert.equal(h.edge_coordinates_mm[1],null);near(h.edge_coordinates_mm[2],20);}for(const h of angle.holes.slice(2))near(h.edge_coordinates_mm[1],20);
 const rail=members.find(d=>d.title==='C형강');near(rail.holes[0].edge_coordinates_mm[0],23.5);near(rail.width_mm,45);near(rail.height_mm,75);
 assert.deepEqual(detailedMembers(structuredClone(r),buildConnections(structuredClone(r))),members);
 for(const d of [front,rail,end,mid,angle]){const svg=dimensionSheetSvg(d),dxf=dimensionSheetDxf(d);assert.ok(!/NaN|Infinity|undefined/.test(svg));assert.ok(svg.includes('관통축'));assert.ok(dxf.includes('$INSUNITS\n70\n4'));assert.equal(holeTableRows(d).length,d.holes.length);}
 if(panelTilt===15){fs.writeFileSync('/tmp/detail-check.svg',dimensionSheetSvg(angle));fs.writeFileSync('/tmp/detail-check.dxf',dimensionSheetDxf(angle));fs.writeFileSync('/tmp/member-check.dxf',dimensionSheetDxf(rail));}
}
// The same drilled axis used by two joints is one physical hole, retaining both references.
const r=make({}),model=buildConnections(r),j=model.joints.find(j=>j.type==='J2'),copy=structuredClone(j);copy.id='COPIED-JOINT';for(const p of copy.parts)for(const h of p.holes||[])[h.a_mm,h.b_mm]=[h.b_mm,h.a_mm];const before=detailedMembers(r,model).find(d=>d.id==='B1'),after=detailedMembers(r,{...model,joints:[...model.joints,copy]}).find(d=>d.id==='B1');assert.equal(before.holes.length,after.holes.length);assert.ok(after.shared_holes.length>0);
const changed=make({j3Frame:40,clampLength:60}),mid=connectionPartDimensions(buildConnections(changed).joints.find(j=>j.bracket?.family==='mid-clamp'))[0];near(mid.length_mm,60);near(mid.holes[0].edge_coordinates_mm[0],30);
const long=partDimensions({id:'long',kind:'base',section:'각관 100 × 50 × 2.8T',a_mm:[0,0,0],b_mm:[30000,0,0],holes:[]});assert.ok(dimensionSheetSvg(long).includes('길이 압축'));assert.ok(dimensionSheetDxf(long).includes('30000'));
console.log('PASS: full member dimensions, four inclinations, original drawing hole datums, end/mid/angle dimensions, duplicate axis references and 1:1 export coordinates');
