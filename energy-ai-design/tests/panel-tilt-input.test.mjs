import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const src=fs.readFileSync('web/pv-design.mjs','utf8'),start=src.indexOf('function applyLayoutAngles(){'),end=src.indexOf("get('applyAngle').onclick",start);
const fields={pvTilt:{value:'20'},pvAngle:{value:'0'},stepStatus:{}},sent=[];
const ctx=vm.createContext({get:id=>fields[id],Number,notice(){},save(){},editor(){},redraw:()=>true,send:(name,cfg)=>sent.push([name,cfg.panelTilt])});
vm.runInContext("let structureConfig={panelTilt:15},roofs=[{}],angleReady=false,placementReady=true,layout={panels:[1,2]};"+src.slice(start,end)+";this.apply=applyLayoutAngles;this.result=()=>({tilt:structureConfig.panelTilt,roof:roofs[0].tiltA});",ctx);
assert.equal(ctx.apply(),true);assert.equal(ctx.result().tilt,20);assert.equal(ctx.result().roof,20);assert.equal(sent.at(-1)[1],20);
fields.pvTilt.value='65';assert.equal(ctx.apply(),false);assert.equal(ctx.result().tilt,20);
fields.pvTilt.value='15';assert.equal(ctx.apply(),true);assert.equal(ctx.result().tilt,15);
console.log('PASS top tilt updates structural and roof calculations; invalid tilt leaves previous configuration unchanged');
