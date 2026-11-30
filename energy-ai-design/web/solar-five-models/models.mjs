import {mountingOutlineSegments} from '../connection-preview.mjs';
import {structurePlan} from './structure-plan.mjs';
export const models=[
 {id:'single',name:'연속형 · 기준선 나란히',axis:'depth',tiers:1,mode:'continuous'},
 {id:'long2',name:'인삼밭식 · 기준선 직각',axis:'width',tiers:2,mode:'repeated'},
 {id:'long3',name:'계단식 · 기준선 직각',axis:'width',tiers:3,mode:'stairs'},
 {id:'short2',name:'인삼밭식 · 기준선 나란히',axis:'depth',tiers:2,mode:'repeated'},
 {id:'short3',name:'계단식 · 기준선 나란히',axis:'depth',tiers:3,mode:'stairs'}
];
export function buildModel(id,p={}){
 const model=models.find(m=>m.id===id);if(!model)throw Error('모델을 선택하세요.');
 const v={width:46.57,depth:18.85,bearing:0,tilt:15,height:.5,setback:.5,moduleWidth:1304,moduleLength:2384,gap:20,watts:730,postSpacing:2.8,baseSpacing:3,railSpacing:1.2,shadow:true,reverse:false,panelsPerRack:2,moduleOrientation:'portrait',stairRise:.3,...p};
 for(const k of ['width','depth'])if(!Number.isFinite(v[k])||v[k]<=0)throw Error('건물 길이는 0보다 커야 합니다.');
 if(!Number.isFinite(v.bearing))throw Error('건물 회전각을 확인하세요.');
 const tiers=Number(v.tiers??model.tiers);
 if(!Number.isSafeInteger(tiers)||tiers<1)throw Error('단 수는 1 이상의 정수로 입력하세요.');
 const t=v.bearing*Math.PI/180;
 const roof={points:[[0,0],[v.width,0],[v.width,v.depth],[0,v.depth]].map(([x,y])=>[x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)])};
 const result=structurePlan(roof,{width:v.moduleWidth/1000,length:v.moduleLength/1000,gap:v.gap/1000,setback:v.setback,watts:v.watts},{layoutAlgorithm:'shadow-pack-v3',layoutMode:model.mode,moduleOrientation:v.moduleOrientation,panelsPerRack:v.panelsPerRack,stairRise:v.stairRise,autoTiers:false,axis:model.axis,tiers,panelAzimuth:v.azimuth,panelTilt:v.tilt,frontHeight:v.height,reserveShadow:v.shadow,reverse:v.reverse,postSpacing:v.postSpacing,baseSpacing:v.baseSpacing,railSpacing:v.railSpacing});
 return {...result,template:{...model,tiers:result.structure.blocks.length,name:model.name+' · '+result.structure.blocks.length+'경사면'},parameters:{...v,...result.parameters,tiers:result.structure.blocks.length}};
}
export function segments(r){const s=r.structure,out=[];const ring=(p,layer)=>p.forEach((a,i)=>out.push({a,b:p[(i+1)%p.length],layer}));for(const roof of s.roofPolygons||[s.roof])ring(roof,'BUILDING');for(const inset of s.insetPolygons||[s.inset||[]])ring(inset,'SETBACK');for(const m of s.posts)out.push({...m,layer:'POST'});for(const m of s.members)out.push({...m,layer:m.kind.toUpperCase()});for(const p of r.panels)ring(p.points3,'PANEL');out.push(...mountingOutlineSegments(r));return out;}
export function dxf(r){
 const pairs=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES'];
 for(const {a,b,layer} of segments(r)){pairs.push(0,'LINE',8,layer);for(const [base,p]of [[10,a],[11,b]])for(let j=0;j<3;j++)pairs.push(base+j*10,(p[j]||0)*1000);}
 pairs.push(0,'ENDSEC',0,'EOF');return pairs.join('\n')+'\n';
}
export function sketchupRuby(r){
 // SketchUp API uses inches internally. Source geometry is in metres.
 const lines=segments(r).map(({a,b,layer})=>`g=groups[${JSON.stringify(layer)}]; g.entities.add_line([${a.map(x=>x*1000).join(',')}].map{|v| v.mm},[${b.map(x=>x*1000).join(',')}].map{|v| v.mm})`);
 return `# Solar parametric model: run in SketchUp Ruby Console via load(path)\nmodel=Sketchup.active_model\nmodel.start_operation('Solar model', true)\nbegin\nroot=model.active_entities.add_group\nroot.name='Solar ${r.template.id}'\ngroups={}\n%w[BUILDING SETBACK POST BASE RAIL BRACE PANEL END_CLAMP MID_CLAMP ANGLE_BRACKET].each{|name| groups[name]=root.entities.add_group; groups[name].name=name}\n${lines.join('\n')}\nmodel.commit_operation\nrescue => e\nmodel.abort_operation\nraise e\nend\n`;
}
