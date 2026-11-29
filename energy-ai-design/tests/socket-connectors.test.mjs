import assert from 'node:assert/strict';
import fs from 'node:fs';
import {structurePlan} from '../web/structure-plan.mjs';
import {buildConnections,connectionBom,connectionSample,connectionRequest} from '../web/connections.mjs';
import {sectionCatalog} from '../web/bracket-connections.mjs';
import {connectionPreviewParts} from '../web/connection-preview.mjs';
import {estimateMaterials} from '../web/material-estimate.mjs';
import {connectionDrawing} from '../web/connection-drawing.mjs';
const options={width:1.304,length:2.384,gap:.02,setback:.5,watts:730};
const make=settings=>structurePlan({points:[[0,0],[20,0],[20,30],[0,30]]},options,{tiers:2,...settings});
for(const postSection of sectionCatalog.post)for(const baseSection of sectionCatalog.base)for(const connectorJ4 of ['socket-l','socket-t']){
 const r=make({postSection,baseSection,connectorJ4}),m=buildConnections(r),j=m.joints.find(j=>j.type==='J4');assert.ok(j);assert.equal(m.issues.filter(x=>!x.startsWith('J2-')).length,0);
 assert.equal(m.joints.filter(j=>j.type==='J1').length,r.structure.posts.length);
 assert.equal(j.parts.filter(p=>p.kind==='connector-shell').length,2);
 const [h,w]=baseSection.match(/\d+(?:\.\d+)?/g).map(Number),shell=j.parts.find(p=>p.kind==='connector-shell');
 assert.equal(Number(shell.section.match(/\d+/)[0]),h+14,'socket follows actual selected section + 1mm gap + 6mm wall');
 assert.ok(j.fasteners.length>=4);assert.ok(connectionPreviewParts(r).every(p=>p.faces.flat(2).every(Number.isFinite)));
 const est=estimateMaterials(r);assert.ok(est.connectorKg>0);assert.equal(est.steelKg,est.memberKg+est.plateKg+est.sleeveKg+est.connectorKg);if(connectorJ4==='socket-t')assert.equal(j.bracket.family,'socket-l','end joints must not masquerade as two-sided T joints');
 const bom=connectionBom(m);assert.equal(bom.filter(p=>p.kind==='조인트 소켓').reduce((n,p)=>n+p.count,0),2*m.joints.filter(j=>j.type==='J4').length);
 assert.deepEqual(connectionBom(buildConnections(structuredClone(r))),bom);
}
for(const f of ['angled','socket-l','socket-t','straight']){const j=connectionSample(f);assert.equal(j.site_quantity,0);assert.ok(connectionDrawing(j).includes('정면'));assert.ok(!connectionDrawing(j).includes('NaN'));assert.equal(new Set(j.parts.map(p=>p.id)).size,j.parts.length);}
const a=connectionSample('straight',{baseSection:'각관 100 × 50 × 2.8T',connectorInsertion:180});assert.equal(a.bracket.main_length_mm,360);assert.equal(a.fasteners.length,4);assert.equal(a.parts.find(p=>p.kind==='connector-shell').section,'각관 114 × 64 × 6T');
assert.throws(()=>connectionSample('straight',{connectorInsertion:40}),/삽입/);
const saved=make({tiers:2,connectorJ4:'socket-t'}),four=make({...saved.structure.cfg,tiers:4}),restored=make(saved.structure.cfg);assert.equal(four.structure.cfg.tiers,4);assert.deepEqual(connectionBom(buildConnections(restored)),connectionBom(buildConnections(saved)));
if(process.argv[2]){const reqs=['angled','socket-l','socket-t','straight'].map(f=>connectionRequest(connectionSample(f)));for(const connectorJ4 of ['socket-l','socket-t']){const r=make({postSection:sectionCatalog.post[2],baseSection:sectionCatalog.base[2],connectorJ4,panelTilt:25});reqs.push(connectionRequest(buildConnections(r).joints.find(j=>j.type==='J4')));}fs.writeFileSync(process.argv[2],JSON.stringify(reqs));}
console.log('PASS: 18 socket configurations, full site BOM, four samples excluded from site quantity, size changes, 2→4→2 restore');
