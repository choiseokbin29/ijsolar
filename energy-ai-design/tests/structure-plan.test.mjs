import assert from 'node:assert/strict';import {structurePlan,polygonsOverlap} from '../web/structure-plan.mjs';import {fits} from '../web/pv-layout.mjs';
const roof={points:[[0,0],[46.57,0],[46.57,18.85],[0,18.85]]},original=JSON.stringify(roof),opts={width:1.303,length:2.384,gap:.02,setback:.5,watts:730};
for(const axis of ['depth','width'])for(const tiers of [1,2,3]){const r=structurePlan(roof,opts,{axis,tiers,panelTilt:15,reserveShadow:true});assert.equal(r.regions.length,tiers);assert.equal(r.kw,r.panels.length*.73);for(const b of r.structure.blocks){assert(Math.abs(b.rearPost-b.frontPost-b.rect[3]*Math.tan(Math.PI/12))<1e-7);for(const c of r.structure.blocks)if(b!==c)assert(!polygonsOverlap(b.shadow,c.corners));}for(const p of r.structure.posts)assert(p.length>=0);for(const p of r.panels)for(const q of p.points)assert(q[0]>=.5-1e-6&&q[0]<=46.07+1e-6&&q[1]>=.5-1e-6&&q[1]<=18.35+1e-6);}
const one=structurePlan(roof,opts,{tiers:1,frontHeight:.5}),higher=structurePlan(roof,opts,{tiers:1,frontHeight:1});assert.equal(one.panels.length,higher.panels.length);assert(Math.abs(higher.structure.blocks[0].rearPost-one.structure.blocks[0].rearPost-.5)<1e-7);
assert.equal(structurePlan(roof,opts,{mode:'reuse'}).structure.posts.length,0);assert.equal(structurePlan(roof,opts,{mode:'direct',panelTilt:0}).structure.members.filter(m=>m.kind==='base').length,0);assert.throws(()=>structurePlan(roof,opts,{mode:'direct',panelTilt:15}),/直接|직접/);assert.throws(()=>structurePlan(roof,opts,{tiers:2.3}),/정수/);assert.equal(JSON.stringify(roof),original);
const rotated={points:roof.points.map(([x,y])=>[1e6+x*Math.cos(.5)-y*Math.sin(.5),2e6+x*Math.sin(.5)+y*Math.cos(.5)])};assert(structurePlan(rotated,opts,{tiers:3}).panels.length>0);console.log('PASS 1/2/3 tiers on both building axes; roof bounds; 30° shadows; column heights; reuse/direct modes; immutable source; rotated geometry');

// Dense mode applies the outer offset once, anchors the first tier, retains
// leftover whole rows, and uses only the configured module gap at each split.
for(const axis of ['depth','width'])for(const tiers of [1,2,3])for(const reverse of [false,true]){
 const dense=structurePlan(roof,opts,{axis,tiers,reverse,panelTilt:20,reserveShadow:false}),single=structurePlan(roof,opts,{axis,tiers:1,reverse,panelTilt:20,reserveShadow:false});
 assert.equal(dense.panels.length,single.panels.length,'tier splits must not discard usable rows');
 const bs=dense.structure.blocks;
 const minV=axis==='width'?(reverse?-46.57:0):(reverse?-18.85:0);
 assert(Math.abs(bs[0].rect[1]-(minV+.5))<1e-7,'first tier starts at outer setback');
 for(let i=1;i<bs.length;i++)assert(Math.abs(bs[i].rect[1]-bs[i-1].rect[1]-bs[i-1].rect[3]-opts.gap)<1e-7,'no redistributed aisle at tier split');
 for(const p of dense.panels)for(const [x,y] of p.points)assert(x>=.5-1e-6&&x<=46.07+1e-6&&y>=.5-1e-6&&y<=18.35+1e-6);
}
const denseTwo=structurePlan(roof,opts,{tiers:2,panelTilt:20,reserveShadow:false}),shadowTwo=structurePlan(roof,opts,{tiers:2,panelTilt:20,reserveShadow:true});
assert.equal(denseTwo.panels.length,238);assert.equal(shadowTwo.panels.length,136);assert.deepEqual(denseTwo.structure.blocks.map(b=>b.rows),[4,3]);
assert.equal(denseTwo.structure.cfg.reserveShadow,false);assert.match(denseTwo.structure.warning,/확보하지 않은/);
const denseRotated=structurePlan(rotated,opts,{tiers:2,panelTilt:20,reserveShadow:false});assert.equal(denseRotated.panels.length,denseTwo.panels.length);
console.log('PASS dense packing: 238 panels, first setback 0.5m, split gap 0.02m, leftover rows retained, axes/reversal/rotation and optional shadow clearance');
// Regression: real VWorld quadrilateral at the tested building is slightly skewed.
// Bounding-box+0.5m anchoring failed; actual inset half-planes must remain usable.
const apiSkew={points:[[998446.8379751195,1900753.299911588],[998493.3636449636,1900755.4041389632],[998494.2155916444,1900736.569112398],[998447.6899218856,1900734.4648840681]]};
for(const tiers of [1,2,3]){const d=structurePlan(apiSkew,opts,{tiers,panelTilt:20,reserveShadow:false});assert.equal(d.panels.length,238);const a=apiSkew.points[0],b=apiSkew.points[1],t=Math.atan2(b[1]-a[1],b[0]-a[0]),local=apiSkew.points.map(([x,y])=>[(x-a[0])*Math.cos(t)+(y-a[1])*Math.sin(t),-(x-a[0])*Math.sin(t)+(y-a[1])*Math.cos(t)]);for(const block of d.structure.blocks)assert(fits([[...local,local[0]]],block.rect,.5));const start=d.structure.blocks[0].rect[1];assert(start-Math.min(...local.map(p=>p[1]))<.501);}
console.log('PASS actual skewed API outline: 238 panels in 1/2/3 tiers with real 0.5m edge clearance');
// The drawing uses the same true edge offset as the layout, not a bounding box.
assert.equal(denseTwo.structure.setback,.5);
assert(denseTwo.structure.inset.length>=4);
const insetXs=denseTwo.structure.inset.map(p=>p[0]),insetYs=denseTwo.structure.inset.map(p=>p[1]);
assert(Math.abs(Math.min(...insetXs)-.5)<1e-7&&Math.abs(Math.max(...insetXs)-46.07)<1e-7);
assert(Math.abs(Math.min(...insetYs)-.5)<1e-7&&Math.abs(Math.max(...insetYs)-18.35)<1e-7);
const skewInset=structurePlan(apiSkew,opts,{tiers:2,panelTilt:20}).structure;
const signedArea=skewInset.roof.reduce((n,p,i)=>{const q=skewInset.roof[(i+1)%skewInset.roof.length];return n+p[0]*q[1]-p[1]*q[0]},0);
for(const p of skewInset.inset)for(let i=0;i<skewInset.roof.length;i++){const a=skewInset.roof[i],b=skewInset.roof[(i+1)%skewInset.roof.length],d=Math.sign(signedArea)*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/Math.hypot(b[0]-a[0],b[1]-a[1]);assert(d>=.5-1e-7);}
console.log('PASS displayed inset: true 0.5m clearance for rectangular and skewed roof boundaries');
