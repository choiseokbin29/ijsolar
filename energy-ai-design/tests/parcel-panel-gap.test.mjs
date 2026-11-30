import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const s=fs.readFileSync('web/pv-design.mjs','utf8'),a=s.indexOf('function baseOptions(){'),b=s.indexOf('let previousZone',a);
const fields={panelPreset:'1.303,2.384',pvWidth:'1304',pvLength:'2384',pvWatts:'730',pvMode:'ground',pvPanelGap:'20',pvGap:'.8',pvSetback:'.5',pvAngle:'0',pvTilt:'20'};
const c=vm.createContext({get:k=>({value:fields[k]}),structureConfig:{enabled:true},Number});vm.runInContext(s.slice(a,b)+'this.options=baseOptions;',c);
assert.equal(c.options().gap,.02);fields.pvMode='roof';assert.equal(c.options().gap,.02);fields.pvMode='ground';c.structureConfig.enabled=false;assert.equal(c.options().gap,.8);
console.log('PASS structural panel spacing is 20mm in both parcel and building modes; simple ground grid retains its separate row gap');
