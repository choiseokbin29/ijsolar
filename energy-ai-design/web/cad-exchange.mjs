// CAD interchange foundation only: no DOM, network, or changes to the live design.
import {zonePoint} from './mixed-design.mjs';
import {designIntegrity} from './project-integrity.mjs';
const point=p=>{if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))throw Error('CAD 좌표는 유효한 XYZ 수치여야 합니다.');return p.slice();};
export function createCadExchange(design){
 if(!design?.structure?.frame)throw Error('CAD로 전달할 구조물 설계가 없습니다.');
 const r=structuredClone(design),origin=r.structure.frame.origin;
 if(!Array.isArray(origin)||origin.length!==2||!origin.every(Number.isFinite))throw Error('설계 기준 좌표를 확인하세요.');
 if(r.mixed&&!r.zonePlans?.length)throw Error('혼합 설계의 구역 원본이 필요합니다.');
 const entities=[],zones=[];
 for(const [index,z]of (r.mixed?r.zonePlans:[r]).entries()){
  const zone=index+1,prefix=r.mixed?`Z${zone}-`:'',f=z.structure.frame;
  for(const v of [f.ex,f.ey,f.u,f.v])if(!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite))throw Error('설계 좌표축을 확인하세요.');
  const to=p=>zonePoint(z,origin,point(p)).map(v=>{if(!Number.isFinite(v))throw Error('CAD 좌표 변환 실패');return v*1000;});
  zones.push({id:zone,name:z.zoneName||`구역 ${zone}`,frame:structuredClone(f),elevation_m:Number(z.structure.cfg.elevation||0)});
  const poly=(id,layer,points,extra={})=>entities.push({id:prefix+id,zone,layer,type:'polyline',closed:true,points_mm:points.map(to),...extra});
  poly('ROOF','ROOF',z.structure.roof,{source:z.structure.cfg.roofSource||'미확인'});
  z.panels.forEach((p,i)=>poly(`PN${i+1}`,'PANEL',p.points3,{tier:p.tier+1}));
  for(const [kind,pre,list]of [['post','P',z.structure.posts],['base','B',z.structure.members.filter(m=>m.kind==='base')],['rail','C',z.structure.members.filter(m=>m.kind==='rail')],['brace','BR',z.structure.members.filter(m=>m.kind==='brace')]])list.forEach((m,i)=>{
   const a=to(m.a),b=to(m.b);entities.push({id:prefix+pre+(i+1),zone,layer:kind.toUpperCase(),type:'line',a_mm:a,b_mm:b,tier:m.tier+1,section:m.section,length_mm:Math.hypot(...a.map((v,j)=>v-b[j])),length_basis:'model-centerline'});
  });
 }
 const ids=new Set(entities.map(e=>e.id));if(ids.size!==entities.length)throw Error('CAD 객체 번호가 중복됩니다.');
 return {schema:'energy-cad-exchange/1',units:'mm',coordinates:{system:'site-relative-east-north-up',origin_projected_m:origin.slice(),source_crs:'unspecified',z_basis:'model-common-elevation'},source:{designRevision:r.designRevision??null,integrity:designIntegrity(r)},zones,layers:['ROOF','PANEL','POST','BASE','RAIL','BRACE'],entities,capabilities:{cadcraft_connected:false,solidcraft_connected:false,import_edits:false},limitations:['치수는 설계 모델 기준이며 실측·제작 절단 치수 승인이 아닙니다.','좌표계 코드는 원본 자료에서 별도로 확인해야 합니다.']};
}
export function assertCadExchangeCurrent(exchange,design){
 if(exchange?.schema!=='energy-cad-exchange/1'||exchange.units!=='mm')throw Error('지원하지 않는 CAD 전달 형식입니다.');
 if(exchange.source.designRevision!==(design.designRevision??null)||exchange.source.integrity.fingerprint!==designIntegrity(design)?.fingerprint)throw Error('설계가 변경됐습니다. CAD 전달 자료를 다시 생성하세요.');
 return true;
}
