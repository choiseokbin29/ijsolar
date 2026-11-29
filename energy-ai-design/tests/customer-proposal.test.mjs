import assert from 'node:assert/strict';
import {structurePlan} from '../web/structure-plan.mjs';
import {layoutReport} from '../web/layout-report.mjs';
import {buildConnections} from '../web/connections.mjs';
const options={width:1.304,length:2.384,gap:.02,setback:.5,watts:730,tilt:20,angle:0};
const layout=structurePlan({points:[[0,0],[36,0],[36,14],[0,14]]},options,{tiers:2,panelTilt:15,connectorJ1:"cleat",connectorJ4:"weld",foundationMode:"none"});
const model=buildConnections(layout),views=Object.fromEntries(['plan','iso','front','side','rear'].map(k=>[k,`<svg data-view="${k}" viewBox="0 0 900 500"></svg>`]));
const html=layoutReport({address:'검사 <현장>',layout,options,structureViews:{views},connections:{model,samples:[]}});
for(const text of ['전체 구조물 입체도','정면도','단면도','후면도','개별 부재 규격·길이','J1 접합 상세','J2 접합 상세','J3 접합 상세','J4 접합 상세','체결 부속 전체 물량','행정서류 참고 자료','15° / 0°','M12×130','M10×130','M8×20'])assert.ok(html.includes(text),text);
assert.ok(!html.includes('검사 <현장>'));assert.ok(html.includes('검사 &lt;현장&gt;'));
assert.equal((html.match(/class="sheet"/g)||[]).length,(html.match(/data-title=/g)||[]).length);
assert.throws(()=>layoutReport({layout:{panels:[]}}),/배치/);
console.log('PASS proposal sections, all view relationships, current tilt, individual lengths, J1-J4 and administrative reference scope');

for(const text of ['접합 좌표 mm','각장 4mm / 총길이 200mm','볼트 없음','추가 접합 부속 없음'])assert.ok(html.includes(text),text);
