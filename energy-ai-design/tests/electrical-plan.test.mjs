import assert from 'node:assert/strict';
import {electricalPlan,electricalSettings,electricalSvg,electricalCsv,publishElectricalResult,currentElectricalResult} from '../web/electrical-plan.mjs';
const r=n=>({designRevision:7,watts:500,kw:n*.5,structure:{cfg:{}},panels:Array.from({length:n},(_,i)=>({tier:0,points3:[[i*2,0,0],[i*2+1,0,0],[i*2+1,2,.5],[i*2,2,.5]]}))});
// Deliberately virtual values for algorithm tests, not any manufacturer's product.
const s={target:17,parallel:2,inverters:1,mppts:4,moduleModel:'VIRTUAL TEST',moduleSource:'test only',watts:500,voc:50,vmp:40,isc:13,imp:12.5,betaVoc:-.25,betaVmp:-.3,cold:-20,hot:75,currentFactor:1.25,inverterModel:'VIRTUAL TEST',inverterSource:'test only',acKw:20,maxDc:1100,mpptMin:200,mpptMax:1000,maxImp:30,maxIsc:40,stringIsc:20,acVoltage:400,pf:1,acMax:32,breaker:40,mainBreaker:40,poles:'3/N/PE 4P',cable:'test, unverified',earthing:'test, unverified'};
let p=electricalPlan(r(28),s);assert.equal(p.status,'preliminary-pass');assert.deepEqual(p.strings.map(x=>x.series),[14,14]);assert.equal(p.mppts.length,1);assert.equal(p.mppts[0].imp,25);assert.equal(p.mppts[0].designIsc,32.5);assert.equal(p.summary.assigned,28);assert.equal(new Set(p.strings.flatMap(s=>s.panelIds)).size,28);assert.equal(p.strings[0].coldVoc,778.75);assert.equal(p.strings[0].hotVmp,476);assert.ok(Math.abs(p.summary.acCurrentPerInverter-28.86751346)<1e-6);
p=electricalPlan(r(28),{...s,maxImp:20});assert.equal(p.mppts.length,2);assert.equal(p.status,'preliminary-pass');
p=electricalPlan(r(28),{...s,maxIsc:30});assert.equal(p.mppts.length,2);
p=electricalPlan(r(28),{...s,maxDc:600});assert.deepEqual(p.strings.map(x=>x.series),[10,9,9]);assert.equal(p.mppts.length,2);assert.ok(p.strings.every(x=>x.coldVoc<=600));
p=electricalPlan(r(20),{...s,mppts:1,parallel:1});assert.equal(p.status,'fail');assert.equal(p.summary.unassigned,10);assert.equal(p.summary.assigned+p.summary.unassigned,20);
p=electricalPlan(r(5),{...s,mpptMin:500});assert.equal(p.status,'fail');assert.equal(p.unassigned.length,5);assert.equal(p.strings.length,0);
p=electricalPlan(r(28),{...s,stringIsc:10});assert.ok(p.checks.some(c=>c.id.includes('커넥터')&&c.status==='fail'));
p=electricalPlan(r(28),{...s,breaker:20,mainBreaker:20});assert.ok(p.checks.filter(c=>c.id.includes('차단기')).every(c=>c.status==='fail'));
p=electricalPlan(r(20));assert.equal(p.status,'incomplete');assert.equal(p.summary.assigned,20);assert.equal(p.strings[0].coldVoc,null);assert.equal(p.summary.acKw,null);assert.ok(p.missing.includes('voc'));assert.equal(p.checks.filter(c=>c.status==='pass').length,0);
for(const raw of [{target:0},{parallel:1.5},{pf:1.1},{currentFactor:.8},{betaVoc:-3},{cold:80,hot:70},{mpptMin:1000,mpptMax:500},{voc:40,vmp:50}])assert.throws(()=>electricalSettings(raw));
assert.throws(()=>electricalPlan(r(20),{...s,hot:1000}));
const mixed=r(28);mixed.mixed=true;mixed.panels.forEach((p,i)=>p.zone=i<14?0:1);mixed.zones=[{panels:14,kw:7},{panels:14,kw:7}];p=electricalPlan(mixed,s);assert.equal(p.mppts.length,2);assert.ok(p.strings.every(s=>s.panelIds.every(id=>p.panels.find(p=>p.id===id).zone===s.zone)));
mixed.zones[1].kw=8.4;p=electricalPlan(mixed,s);assert.equal(p.status,'fail');assert.ok(p.checks.some(c=>c.id.includes('명판 W')&&c.status==='fail'));assert.equal(p.summary.dcKw,15.4);
const opposite=r(28);for(const p of opposite.panels.slice(14))p.points3=p.points3.map(([x,y,z])=>[x,y,-z]);assert.equal(electricalPlan(opposite,s).mppts.length,2);
p=electricalPlan(r(28),{...s,moduleModel:'<script>&"',inverterModel:'<img>'});const svg=electricalSvg(p);assert.ok(!svg.includes('<img>'));assert.ok(svg.includes('&lt;img&gt;'));assert.equal((svg.match(/DC → AC/g)||[]).length,1);assert.equal((svg.match(/분기 40A/g)||[]).length,1);assert.ok(electricalCsv(p).includes('PV0028'));
publishElectricalResult(p);assert.equal(currentElectricalResult(8),null);assert.equal(currentElectricalResult(7).summary.panels,28);publishElectricalResult(null);assert.equal(currentElectricalResult(7),null);
for(let n=1;n<=600;n++){const p=electricalPlan(r(n),s),ids=p.strings.filter(s=>s.inverter!==null).flatMap(s=>s.panelIds).concat(p.unassigned);assert.equal(ids.length,n);assert.equal(new Set(ids).size,n);assert.equal(p.summary.assigned+p.summary.unassigned,n);for(const t of p.mppts){assert.equal(new Set(p.strings.filter(s=>t.strings.includes(s.id)).map(s=>s.series)).size,1);}}
console.log('electrical-plan: allocation, temperature limits, MPPT current, missing input, multi-zone, conservation, export and invalidation passed');
