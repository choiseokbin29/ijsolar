import assert from 'node:assert/strict';
import {structurePlan,defaultStructure} from '../web/structure-plan.mjs';
import {memberSchedule,memberDetailSvg} from '../web/member-details.mjs';
const roof={points:[[0,0],[16,0],[16,10],[0,10]]};
const build=(length=2.384,railOffset=.2,width=1.304)=>structurePlan(roof,{width,length,gap:.02,setback:.5,watts:730},{tiers:2,reserveShadow:false,railOffset});
const a=build(),b=build(2,.3,1.1);
assert.equal(defaultStructure.postSection,'각관 100 × 100 × 2.8T');assert.equal(defaultStructure.baseSection,'각관 100 × 100 × 2.8T');assert.equal(defaultStructure.railOffset,.2);
for(const [r,L,offset] of [[a,2.384,.2],[b,2,.3]]){for(const block of r.structure.blocks){const rails=r.structure.members.filter(m=>m.kind==='rail'&&m.tier===block.index);assert.equal(rails.length,block.rows*2);const y=block.rect[1],ph=L*Math.cos(15*Math.PI/180);assert.ok(Math.abs(rails[0].a[1]-(y+ph*offset))<1e-8);assert.ok(Math.abs(rails[1].a[1]-(y+ph*(1-offset)))<1e-8);assert.ok(r.structure.members.some(m=>m.kind==='base'&&m.role==='frame-tie'&&m.tier===block.index));}assert.ok(memberSchedule(r).every(m=>m.thickness===2.8));assert.ok(!memberDetailSvg(r).includes('NaN'));}
assert.notEqual(a.panels.length,b.panels.length);assert.notEqual(a.structure.totalBaseLength,b.structure.totalBaseLength);
const custom=structurePlan(roof,{width:1.304,length:2.384,gap:.02,setback:.5,watts:730},{tiers:2,baseSection:'각관 120 × 120 × 3T'});assert.equal(custom.structure.cfg.baseDepth,.12);assert.ok(memberSchedule(custom).filter(m=>m.kind==='베이스').every(m=>m.thickness===3));
console.log('PASS panel dimensions and 20/30% attachment positions drive rails, frame, post schedule; section heights and custom wall thickness retained');
