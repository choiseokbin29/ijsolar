import {checkMixed} from './mixed-checks.mjs';
export function zonePoint(r,origin,p){const f=r.structure.frame,bx=p[0]*f.u[0]+p[1]*f.v[0],by=p[0]*f.u[1]+p[1]*f.v[1];return [f.origin[0]+bx*f.ex[0]+by*f.ey[0]-origin[0],f.origin[1]+bx*f.ex[1]+by*f.ey[1]-origin[1],p[2]+Number(r.structure.cfg.elevation||0)];}
export function mergeDesigns(results){
 if(!results.length)throw Error('혼합할 구역이 없습니다.');
 const out=structuredClone(results[0]),origin=results[0].structure.frame.origin;let offset=0;
 out.panels=[];out.regions=[];out.faceSummary=[];out.structure.blocks=[];out.structure.posts=[];out.structure.members=[];out.kw=0;out.zones=[];out.zonePlans=structuredClone(results);
 for(const [zone,r]of results.entries()){
 const f=r.structure.frame,to=p=>{const bx=p[0]*f.u[0]+p[1]*f.v[0],by=p[0]*f.u[1]+p[1]*f.v[1];return [f.origin[0]+bx*f.ex[0]+by*f.ey[0]-origin[0],f.origin[1]+bx*f.ex[1]+by*f.ey[1]-origin[1],p[2]+Number(r.structure.cfg.elevation||0)]};
 out.zones.push({zone:zone+1,parameters:r.parameters,panels:r.panels.length,kw:r.kw,roofIndex:r.roofIndex??zone,faceIndex:r.activeRoofFace??0,name:r.zoneName||("구역 "+(zone+1)),roofSurface:r.structure.roofSurface});
 out.panels.push(...r.panels.map(p=>({...p,zone,tier:p.tier+offset,points3:p.points3.map(to),...(p.frameBottomPoints3?{frameBottomPoints3:p.frameBottomPoints3.map(to)}:{})})));
 out.structure.posts.push(...r.structure.posts.map(m=>({...m,zone,tier:m.tier+offset,a:to(m.a),b:to(m.b)})));
 out.structure.members.push(...r.structure.members.map(m=>({...m,zone,tier:m.tier+offset,a:to(m.a),b:to(m.b)})));
 for(const b of r.structure.blocks){const points3=b.points3.map(to),xs=points3.map(p=>p[0]),ys=points3.map(p=>p[1]);out.structure.blocks.push({...b,zone,tilt:r.parameters.tilt,index:b.index+offset,points3,corners:points3.map(p=>p.slice(0,2)),shadow:b.shadowWorld.map(p=>[p[0]-origin[0],p[1]-origin[1]]),rect:[Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)]});}
 out.regions.push(...r.regions);out.faceSummary.push(...r.faceSummary.map(s=>({...s,name:`${r.zoneName||"구역 "+(zone+1)} · ${s.name}`})));out.kw+=r.kw;offset+=r.structure.blocks.length;
 }
 out.structure.frame={origin,ex:[1,0],ey:[0,1],u:[1,0],v:[0,1]};out.structure.roof=results[0].structure.roof.map(p=>{const f=results[0].structure.frame,bx=p[0]*f.u[0]+p[1]*f.v[0],by=p[0]*f.u[1]+p[1]*f.v[1];return [bx*f.ex[0]+by*f.ey[0],bx*f.ex[1]+by*f.ey[1],p[2]+Number(results[0].structure.cfg.elevation||0)]});
 for(const k of ['panelArea','footArea','totalBaseLength','totalRailLength'])out.structure[k]=results.reduce((n,r)=>n+r.structure[k],0);
 out.structure.roofPolygons=results.map(r=>r.structure.roof.map(p=>zonePoint(r,origin,p)));out.structure.insetPolygons=results.map(r=>(r.structure.inset||[]).map(p=>zonePoint(r,origin,p)));out.structure.inset=[];out.structure.packing=null;out.structure.roofSurface=null;out.structure.cfg.elevation=0;out.structure.postCount=out.structure.posts.length;out.mixedChecks=checkMixed(results);out.mixed=true;out.structure.warning+=' 혼합 구역 사이의 상호 음영·충돌은 별도 확인이 필요합니다.';return out;
}
