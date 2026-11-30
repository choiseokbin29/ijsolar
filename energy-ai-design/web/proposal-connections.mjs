import {backgroundJob} from './background-job.mjs';
import {buildConnections,connectionRequest} from './connections.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function connectionFigure(j,cad,explode=0){
 const yaw=-Math.PI/4,elev=.45,center=j.point_mm,faces=[];
 const project=p=>{const [x,y,z]=p.map((v,i)=>v-center[i]),u=x*Math.cos(yaw)-y*Math.sin(yaw),v=x*Math.sin(yaw)+y*Math.cos(yaw);return [u,v*Math.sin(elev)-z*Math.cos(elev),v*Math.cos(elev)+z*Math.sin(elev)]};
 for(const [i,p] of cad.parts.entries()){
  const source=j.parts.find(q=>q.id===p.id),mid=source?.a_mm.map((v,k)=>(v+source.b_mm[k])/2)||center,delta=mid.map((v,k)=>v-center[k]),norm=Math.hypot(...delta)||1;
  const off=explode&&source&&!['post','base','rail'].includes(source.kind)?delta.map(v=>v/norm*explode):[0,0,0];
  const color={post:'#8497a0',base:'#d39a4d',rail:'#15958b',frame:'#6db1da',plate:'#bda066',weld:'#a17055'}[source?.kind]||'#43667f';
  for(const f of p.mesh||[]){const a=f.map(pt=>project(pt.map((v,k)=>v+off[k])));faces.push({a,depth:a.reduce((n,p)=>n+p[2],0)/a.length,color});}
 }
 if(!faces.length)throw Error('CAD 형상 이미지가 없습니다.');
 const pts=faces.flatMap(f=>f.a),min=[0,1].map(i=>Math.min(...pts.map(p=>p[i]))),max=[0,1].map(i=>Math.max(...pts.map(p=>p[i]))),scale=Math.min(830/Math.max(1,max[0]-min[0]),380/Math.max(1,max[1]-min[1])),xy=p=>[500+(p[0]-(min[0]+max[0])/2)*scale,240+(p[1]-(min[1]+max[1])/2)*scale];
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 470"><rect width="1000" height="470" fill="white"/>${faces.sort((a,b)=>a.depth-b.depth).map(f=>`<polygon points="${f.a.map(p=>xy(p).join(',')).join(' ')}" fill="${f.color}" stroke="${f.color}" stroke-width=".15"/>`).join('')}<text x="25" y="25" font-size="17" fill="#173d36">${esc(j.id)} / ${explode?'분해도 (부품 이동 표시)':'조립도'} / CAD 실가공 구멍 모델</text></svg>`;
}
export async function proposalConnections(layout,onProgress=()=>{},signal){
 if(typeof document!=='undefined')return backgroundJob('connections',{layout},{signal,onProgress});
 const model=buildConnections(layout),samples=[],failures=[];
 for(const zone of layout.mixed?layout.zones.map(z=>z.zone):[null])for(const type of ['J0','J1','J2','J3','J4']){
  signal?.throwIfAborted();const j=model.joints.find(j=>j.type===type&&(zone===null||j.zone===zone));if(!j)continue;onProgress((zone===null?'':'구역 '+zone+' · ')+type+' 접합부 CAD 생성 중…');
  try{const response=await fetch('/api/cad-check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(connectionRequest(j)),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(60000)]):AbortSignal.timeout(60000)}),cad=await response.json();if(!response.ok)throw Error(cad.error||'CAD 서버 오류');if(!cad.parts?.length||!cad.parts.every(p=>p.valid))throw Error('유효 솔리드 확인 실패');samples.push({joint:j,cad,assembly:connectionFigure(j,cad),exploded:connectionFigure(j,cad,100)});}catch(e){if(signal?.aborted)throw signal.reason;failures.push({id:j.id,type,zone,error:e.message});}
 }
 return {model,samples,failures};
}
