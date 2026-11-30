import {buildConnections} from './connections.mjs';
// Dimensional records come from the same member endpoints and CAD hole descriptors.
// A = distance along the part from its a_mm end; U/V = section coordinates.
export const detailFormat=n=>Number(n).toLocaleString('en-US',{useGrouping:false,maximumFractionDigits:3});
export const detailEscape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/Math.hypot(...a));
function axes(p){const a=p.a_mm,b=p.b_mm,A=unit(sub(b,a));if(p.primitive==='profile')return [A,p.profile_u,p.profile_v];const U0=unit(cross(Math.abs(A[2])>.9?[0,1,0]:[0,0,1],A)),V0=cross(A,U0),t=Number(p.roll_deg||0)*Math.PI/180;return [A,add(mul(U0,Math.cos(t)),mul(V0,Math.sin(t))),add(mul(V0,Math.cos(t)),mul(U0,-Math.sin(t)))];}
function shape(p){
 if(p.primitive==='profile')return {polygon:p.profile_mm,thickness:null};
 if(p.section){const n=String(p.section).match(/\d+(?:\.\d+)?/g)?.map(Number)||[],[h,w,lip,t0]=n,t=n.length>=4?t0:lip;
  if(/^C-/i.test(p.section))return {polygon:[[-w/2,-h/2],[w/2,-h/2],[w/2,-h/2+lip],[w/2-t,-h/2+lip],[w/2-t,-h/2+t],[-w/2+t,-h/2+t],[-w/2+t,h/2-t],[w/2-t,h/2-t],[w/2-t,h/2-lip],[w/2,h/2-lip],[w/2,h/2],[-w/2,h/2]],thickness:t};
  if(/각관/.test(p.section))return {polygon:[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],inner:[[-w/2+t,-h/2+t],[w/2-t,-h/2+t],[w/2-t,h/2-t],[-w/2+t,h/2-t]],thickness:t};
  // H sections are retained as a labelled envelope, not a fabricated section detail.
  return {polygon:[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],thickness:t,envelope:true};
 }
 if(p.primitive==='box')return {polygon:[[-p.width_mm/2,-p.height_mm/2],[p.width_mm/2,-p.height_mm/2],[p.width_mm/2,p.height_mm/2],[-p.width_mm/2,p.height_mm/2]],thickness:Math.hypot(...sub(p.b_mm,p.a_mm))};
 const r=p.diameter_mm/2;return {polygon:Array.from({length:48},(_,i)=>[r*Math.cos(i*Math.PI/24),r*Math.sin(i*Math.PI/24)]),inner:p.inner_mm?Array.from({length:48},(_,i)=>[p.inner_mm/2*Math.cos(i*Math.PI/24),p.inner_mm/2*Math.sin(i*Math.PI/24)]):undefined,diameter:p.diameter_mm,bore:p.inner_mm};
}
function projectedHole(p,h,basis,length){
 const [A,U,V]=basis,center=mul(add(h.a_mm,h.b_mm),.5),N=unit(sub(h.b_mm,h.a_mm)),w=sub(center,p.a_mm),c=dot(A,N),den=1-c*c,t=den>1e-10?(dot(w,A)-dot(w,N)*c)/den:length/2,s=t*c-dot(w,N),point=add(center,mul(N,s)),rel=sub(point,p.a_mm),local=[dot(rel,A),dot(rel,U),dot(rel,V)],direction=[c,dot(N,U),dot(N,V)];
 return {diameter_mm:h.diameter_mm,coordinate_mm:point,local_mm:local,direction,through_axis:['A','U','V'][direction.findIndex(x=>Math.abs(x)>.999999)]||'inclined'};
}
export function partDimensions(p,{jointId='',thickness=null,scope='단품 형상 입력안'}={}){
 const basis=axes(p),length=Math.hypot(...sub(p.b_mm,p.a_mm)),section=shape(p),lo=[0,Math.min(...section.polygon.map(x=>x[0])),Math.min(...section.polygon.map(x=>x[1]))],hi=[length,Math.max(...section.polygon.map(x=>x[0])),Math.max(...section.polygon.map(x=>x[1]))],holes=(p.holes||[]).map((h,i)=>({...projectedHole(p,h,basis,length),id:'H'+(i+1),source_joint_ids:jointId?[jointId]:[]}));
 for(const h of holes)h.edge_coordinates_mm=h.local_mm.map((v,i)=>Math.abs(h.direction[i])>.999999?null:v-lo[i]);
 return {schema:'energy-part-dimensions/1',units:'mm',id:p.id,label:p.label||p.kind,kind:p.kind,section:p.section||'',material:p.material||'재질 미지정',origin_mm:p.a_mm,basis_AUV:basis,length_mm:length,width_mm:hi[1]-lo[1],height_mm:hi[2]-lo[2],thickness_mm:section.thickness??thickness,diameter_mm:section.diameter,bore_mm:section.bore,profile:section,lo,hi,holes,scope,datum:'A=부재 시작점 a_mm부터, U/V=단면 최소 외곽선부터. 관통축 방향 좌표는 표시하지 않음.',length_status:'중심선/형상 길이 · 절단 여유·끝단 가공·공차 미반영'};
}
export function connectionPartDimensions(j){return j.parts.filter(p=>!['bolt','head','nut','washer','post','base','rail','panel-frame'].includes(p.kind)).map(p=>({...partDimensions(p,{jointId:j.id,thickness:j.bracket?.plate_thickness_mm,scope:j.status}),joint_id:j.id,bracket:j.bracket||null}));}
export function detailedMembers(r,model){
 if(!r?.structure)return [];
 if(r.mixed){let offset=0;return (r.zonePlans||[]).flatMap((z,i)=>{const prefix="Z"+(i+1)+"-",rows=detailedMembers(z,buildConnections(z)).map(m=>({...m,id:prefix+m.id,label:prefix+m.label,zone:i+1,zone_name:z.zoneName,tier:m.tier+offset,joint_ids:m.joint_ids.map(j=>prefix+j),holes:m.holes.map(h=>({...h,source_joint_ids:h.source_joint_ids.map(j=>prefix+j)})),design_revision:r.designRevision??null,coordinate_scope:"zone-local-mm"}));offset+=z.structure.blocks.length;return rows;});}
 const s=r.structure,out=[],sources=[['P','기둥',s.posts],['B','베이스',s.members.filter(m=>m.kind==='base')],['C','C형강',s.members.filter(m=>m.kind==='rail')],['BR','가새',s.members.filter(m=>m.kind==='brace')]];
 // Index each connection part once; preserve original joint/part order.
 const partsByMember=new Map(),tierBounds=new Map();
 for(const j of model.joints)for(const part of j.parts){if(!partsByMember.has(part.id))partsByMember.set(part.id,[]);partsByMember.get(part.id).push({j,part});}
 for(const post of s.posts){const y=post.a[1],b=tierBounds.get(post.tier)||[Infinity,-Infinity];b[0]=Math.min(b[0],y);b[1]=Math.max(b[1],y);tierBounds.set(post.tier,b);}
 for(const [prefix,title,src]of sources)for(const [i,m]of src.entries()){
  const id=prefix+(i+1),p={...m,id,label:id+' '+title,kind:prefix==='P'?'post':m.kind,a_mm:mul(m.a,1000),b_mm:mul(m.b,1000),holes:[]},bounds=tierBounds.get(m.tier)||[Infinity,-Infinity],position=prefix==='P'?(Math.abs(m.a[1]-bounds[0])<1e-6?'앞기둥':Math.abs(m.a[1]-bounds[1])<1e-6?'뒤기둥':'중간기둥'):m.role==='frame-tie'?'앞·뒤 가로 연결':prefix==='C'?'패널 가로 지지':'경사 방향',base=partDimensions(p,{scope:'전체 부재 기준 천공 위치 입력안'}),byHole=new Map(),jointIds=[];
  for(const {j,part} of partsByMember.get(id)||[]){jointIds.push(j.id);for(const h of part.holes||[]){const value=projectedHole(p,h,base.basis_AUV,base.length_mm),key=[...value.coordinate_mm.map(x=>Number(x.toFixed(5))),...value.direction.map(x=>Number((x*(value.direction.find(n=>Math.abs(n)>1e-8)<0?-1:1)).toFixed(6))),value.diameter_mm].join('|'),old=byHole.get(key);if(old){if(!old.source_joint_ids.includes(j.id))old.source_joint_ids.push(j.id);}else byHole.set(key,{...value,source_joint_ids:[j.id]});}}
  base.holes=[...byHole.values()].sort((a,b)=>a.local_mm[0]-b.local_mm[0]||a.local_mm[1]-b.local_mm[1]).map((h,i)=>({...h,id:'H'+(i+1),edge_coordinates_mm:h.local_mm.map((v,k)=>Math.abs(h.direction[k])>.999999?null:v-base.lo[k]),from_b_mm:base.length_mm-h.local_mm[0]}));
  out.push({...base,design_revision:r.designRevision??null,title,tier:m.tier+1,position,endpoint_b_mm:p.b_mm,joint_ids:[...new Set(jointIds)],shared_holes:base.holes.filter(h=>h.source_joint_ids.length>1).map(h=>h.id)});
 }
 return out;
}
export function holeTableRows(d){return d.holes.map(h=>[h.id,'Ø'+detailFormat(h.diameter_mm),...h.edge_coordinates_mm.map(v=>v===null?'관통축':detailFormat(v)),h.through_axis,h.source_joint_ids.join(', ')]);}
