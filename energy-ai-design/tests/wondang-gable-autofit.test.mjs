import assert from 'node:assert/strict';
import {ridgeCandidate} from '../web/roof-analysis.mjs';
import {roofAssembly} from '../web/roof-precision.mjs';
import {tierPlans} from '../web/tier-recommend.mjs';
const points=[[970144.5667198783,1892105.8727576958],[970136.7082406615,1892111.5373615406],[970141.1056586776,1892117.4736234585],[970148.8967141808,1892111.7613913482]];
const ridge=ridgeCandidate(points),roof=roofAssembly({points,type:'gable',ridgeLine:ridge.line,ridge:ridge.line,tiltA:15,tiltB:15});
const options={width:1.304,length:2.384,watts:730,gap:.02,setback:.5,tilt:15,angle:0};
for(const [i,face]of roof.faces.entries())for(const layoutMode of ['continuous','repeated','stairs']){
 const cfg={enabled:true,layoutAlgorithm:'shadow-pack-v3',layoutMode,axis:'width',moduleOrientation:'portrait',panelsPerRack:2,panelAzimuth:ridge.azimuth,reverse:false,autoTiers:true,tiers:1,roofTilt:15,panelTilt:15,frontHeight:.5,reserveShadow:true,stairRise:.3,elevation:roof.offsets[i]};
 assert.equal(tierPlans(face,options,cfg).ranked.length,0);
 const fixed=tierPlans(face,options,{...cfg,autoFitRack:true});assert.equal(fixed.ranked[0].count,6);assert.equal(fixed.autoFit.rows,1);
 assert.equal(fixed.plans.get(fixed.ranked[0].tiers).structure.cfg.panelAzimuth,ridge.azimuth);
 assert.equal(tierPlans(face,options,{...cfg,autoFitRack:true,autoTiers:false}).ranked.length,0);
}
console.log('Wondang small gable: six actual-coordinate face/mode scenarios; 30 assertions');
