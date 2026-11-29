import assert from 'node:assert/strict';
import {structurePlan} from '../web/structure-plan.mjs';
import {buildConnections,connectionBom} from '../web/connections.mjs';
import {sectionCatalog} from '../web/bracket-connections.mjs';
import {connectionPreviewParts} from '../web/connection-preview.mjs';
import {layoutReport} from '../web/layout-report.mjs';
const opts={width:1.304,length:2.384,gap:.02,setback:.5,watts:730};
for(const post of sectionCatalog.post)for(const base of sectionCatalog.base)for(const connectorJ4 of ['angle','cover']){
 const r=structurePlan({points:[[0,0],[10,0],[10,6],[0,6]]},opts,{tiers:1,postSection:post,baseSection:base,connectorJ4}),m=buildConnections(r),get=t=>m.joints.filter(j=>j.type===t);
 assert.equal(get('J1').length,r.structure.posts.length,'different widths retain all post joints');assert.equal(get('J0').length,r.structure.posts.length);
 for(const j of get('J1')){assert.equal(j.fasteners.length,3);assert.equal(j.bracket.base_mm[1],Number(base.match(/\d+/g)[1]));}
 for(const j of get('J0')){assert.equal(j.fasteners.length,4);assert.equal(j.bracket.width_mm,Number(post.match(/\d+/)[0])+140);}
 assert.ok(get('J2').length>0);assert.ok(get('J4').length>0);
 const bom=connectionBom(m);assert.equal(bom.filter(x=>x.kind==='앵커').reduce((a,b)=>a+b.count,0),4*r.structure.posts.length);
 assert.equal(bom.filter(x=>x.kind==='와셔').reduce((a,b)=>a+b.count,0),m.joints.flatMap(j=>j.fasteners).reduce((a,b)=>a+b.washers,0));
 const meshes=connectionPreviewParts(r);assert.ok(meshes.some(p=>p.joint.startsWith('J0')));assert.ok(meshes.every(p=>p.faces.flat(2).every(Number.isFinite)));
 const restored=buildConnections(structuredClone(r));assert.deepEqual(connectionBom(restored),bom);
 const html=layoutReport({layout:r,options:opts});assert.ok(html.includes('J0 접합 상세'));assert.ok(html.includes('앵커'));
}
console.log('PASS 18 bracket configurations, dissimilar sections, foundation auto sizing, full BOM, previews and restore consistency');
