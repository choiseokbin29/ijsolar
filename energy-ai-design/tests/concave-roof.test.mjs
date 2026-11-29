import assert from 'node:assert/strict';
import fs from 'node:fs';
import {structurePlan} from '../web/structure-plan.mjs';
import {tierPlans} from '../web/tier-recommend.mjs';
import {fits} from '../web/pv-layout.mjs';
const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/geumdang2-community-roof.json',import.meta.url))),roof={points:fixture.points},before=JSON.stringify(roof);
const opts={width:1.303,length:2.384,gap:.02,setback:.5,watts:730};
function inside(r){const points=r.structure.roof.map(p=>p.slice(0,2)),boundary=[[...points,points[0]]];for(const block of r.structure.blocks)assert(fits(boundary,block.rect,.5),'support block must preserve 0.5m to actual concave roof');assert(r.panels.length>0)}
for(const axis of ['depth','width'])for(const reverse of [false,true])for(const reserveShadow of [false,true]){
 const choices=tierPlans(roof,opts,{axis,reverse,reserveShadow,panelTilt:15});assert(choices.ranked.length,'real village hall must have a feasible candidate');for(const r of choices.plans.values())inside(r);
}
assert.equal(structurePlan(roof,opts,{tiers:2,panelTilt:15}).panels.length,20);
assert.equal(structurePlan(roof,opts,{axis:'width',tiers:2,panelTilt:15}).panels.length,24);
assert.equal(JSON.stringify(roof),before,'API outline must never be rectified or mutated');
// A closed exclusion placed inside a previously valid panel must never be covered.
const base=structurePlan(roof,opts,{tiers:1}),p=base.panels[0].points,center=[0,1].map(i=>p.reduce((s,q)=>s+q[i],0)/p.length),hole=[[-.1,-.1],[.1,-.1],[.1,.1],[-.1,.1]].map(q=>q.map((v,i)=>v+center[i]));
const excluded={...roof,holes:[hole]},choices=tierPlans(excluded,opts,{panelTilt:15});assert(choices.ranked.length);
for(const r of choices.plans.values()){
 const f=r.structure.frame,to=q=>{const a=q.map((v,i)=>v-f.origin[i]),b=[a[0]*f.ex[0]+a[1]*f.ex[1],a[0]*f.ey[0]+a[1]*f.ey[1]];return [b[0]*f.u[0]+b[1]*f.u[1],b[0]*f.v[0]+b[1]*f.v[1]]},outer=roof.points.map(to),inner=hole.map(to);for(const b of r.structure.blocks)assert(fits([[...outer,outer[0]],[...inner,inner[0]]],b.rect,.5));
}
console.log('PASS actual concave village hall: both axes, reversed front, shadows, original outline, setback and exclusion preserved');
