import assert from 'node:assert/strict';
import fs from 'node:fs';
import {defaultStructure,structurePlan} from '../web/structure-plan.mjs';
import {tierPlans} from '../web/tier-recommend.mjs';
import {buildConnections,connectionBom} from '../web/connections.mjs';
// Saved numeric defaults must be selectable: 0.2/0.3 must never become an empty value.
const ui=fs.readFileSync(new URL('../web/structure-ui.mjs',import.meta.url),'utf8');
const values=[...ui.matchAll(/<select data-key="railOffset">([\s\S]*?)<\/select>/g)][0][1];
for(const n of [.2,.25,.3])assert.ok(values.includes(`value="${String(n)}"`),`saved support ${n} missing from UI`);
const roof={points:[[0,0],[72.35,0],[72.32,26.25],[0,25.29]]};
const opts={width:1.304,length:2.384,gap:.02,setback:.5,watts:730};
const signature=r=>({panels:r.panels,posts:r.structure.posts,members:r.structure.members,bom:connectionBom(buildConnections(r))});
for(const offset of [.2,.3]){
 const settings={...defaultStructure,enabled:true,autoTiers:false,tiers:4,railOffset:offset};
 const first=tierPlans(roof,opts,settings).plans.get(4);assert.ok(first);
 const saved=JSON.parse(JSON.stringify({roof,opts,settings}));
 const restored=tierPlans(saved.roof,saved.opts,saved.settings).plans.get(4);
 assert.deepEqual(signature(restored),signature(first));
 const changed={...settings,panelTilt:16};
 const after=tierPlans(roof,opts,changed).plans.get(4);assert.ok(after);
 assert.deepEqual(signature(after),signature(structurePlan(roof,opts,changed)));
 assert.deepEqual(signature(tierPlans(roof,opts,settings).plans.get(4)),signature(first));
}
console.log('PASS 4-tier edit/restore geometry and connection BOM, 20%/30% saved support selection');
