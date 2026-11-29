import {detailFormat as f,detailEscape as esc} from './detail-dimensions.mjs';
const views=[{name:'길이 A × 단면 U',x:0,y:1,out:2},{name:'길이 A × 단면 V',x:0,y:2,out:1},{name:'단면 U × V',x:1,y:2,out:0}];
function axisSegment(d,h,v){let lo=-Infinity,hi=Infinity;for(const i of [v.x,v.y]){const n=h.direction[i],p=h.local_mm[i];if(Math.abs(n)<1e-10){if(p<d.lo[i]-1e-6||p>d.hi[i]+1e-6)return null;continue;}const a=(d.lo[i]-p)/n,b=(d.hi[i]-p)/n;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));}if(!Number.isFinite(lo)||!Number.isFinite(hi)||hi<lo)return null;return [lo,hi].map(t=>h.local_mm.map((p,i)=>p+h.direction[i]*t));}
function edges(d){const result=[];for(const poly of [d.profile.polygon,d.profile.inner].filter(Boolean)){
 for(const a of [0,d.length_mm])for(let i=0;i<poly.length;i++)result.push([[a,...poly[i]],[a,...poly[(i+1)%poly.length]]]);
 for(const p of poly)result.push([[0,...p],[d.length_mm,...p]]);
 }return result;}
export function dimensionSheetSvg(d){
 if(!d)return '';
 const height=525+Math.max(1,d.holes.length)*25;let out=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${height}" role="img" aria-label="${esc(d.id)} 실제 치수와 천공 위치 상세"><rect width="1200" height="${height}" fill="white"/><text x="20" y="30" font-size="22" fill="#143e36">${esc(d.id)} · ${esc(d.label)}</text><text x="20" y="57" font-size="15">${esc(d.section||d.kind)} / A길이 ${f(d.length_mm)} · U폭 ${f(d.width_mm)} · V높이 ${f(d.height_mm)} · T ${d.thickness_mm?f(d.thickness_mm):'미정'} mm</text>`;
 const text=(x,y,t,size=13)=>`<text x="${x}" y="${y}" font-size="${size}" fill="#183e37">${esc(t)}</text>`,line=(a,b,color='#52757b',dash=false)=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width=".9"${dash?' stroke-dasharray="4 3"':''}/>`;
 for(const [i,v]of views.entries()){
  const x0=i*400+48,y0=118,w=d.hi[v.x]-d.lo[v.x],h=d.hi[v.y]-d.lo[v.y],uniform=Math.min(290/Math.max(w,1),205/Math.max(h,1)),compressed=v.x===0&&w>15*Math.max(h,1),sx=compressed?290/w:uniform,sy=compressed?130/Math.max(h,1):uniform,to=p=>[x0+(p[v.x]-d.lo[v.x])*sx,y0+205-(p[v.y]-d.lo[v.y])*sy],seen=new Set(),labels=new Map();
  out+=text(i*400+20,91,v.name+(compressed?' · 길이 압축/구멍기호 확대':''),14);
  for(const [a,b]of edges(d)){const aa=to(a),bb=to(b),key=[aa.map(x=>x.toFixed(3)).join(','),bb.map(x=>x.toFixed(3)).join(',')].sort().join('|');if(seen.has(key))continue;seen.add(key);out+=line(aa,bb);}
  for(const hole of d.holes){const p=to(hole.local_mm);if(Math.abs(hole.direction[v.out])>.999999){const rx=compressed?3:hole.diameter_mm/2*sx,ry=compressed?3:hole.diameter_mm/2*sy;out+=`<ellipse cx="${p[0]}" cy="${p[1]}" rx="${rx}" ry="${ry}" fill="white" stroke="#b45339" stroke-width="1"/>`;}else{const segment=axisSegment(d,hole,v);if(segment)out+=line(to(segment[0]),to(segment[1]),'#ba7059',true);}if(d.holes.length<=16){const key=p.map(x=>x.toFixed(2)).join(','),old=labels.get(key)||{p,ids:[]};old.ids.push(hole.id);labels.set(key,old);}}
  for(const {p,ids}of labels.values())out+=text(p[0]+4,p[1]-5,ids.join('/'),10);
  const A=[x0,y0+224],B=[x0+w*sx,y0+224];out+=line(A,B)+line([A[0],A[1]-4],[A[0],A[1]+4])+line([B[0],B[1]-4],[B[0],B[1]+4])+text(x0+Math.max(0,w*sx/2-25),y0+244,`${['A','U','V'][v.x]} ${f(w)} mm`,13);
  const D=[x0+w*sx+16,y0+205],E=[D[0],y0+205-h*sy];out+=line(D,E)+line([D[0]-4,D[1]],[D[0]+4,D[1]])+line([E[0]-4,E[1]],[E[0]+4,E[1]])+text(D[0]+3,(D[1]+E[1])/2,`${['A','U','V'][v.y]} ${f(h)}`,12);
 }
 out+=text(20,397,'기준: A=시작점부터 / U·V=단면 최소 외곽선부터 / 관통축 좌표 — / 표시 치수는 실제 mm',14)+text(20,422,'단면 R·모따기·가공공차·끝단 절단 형상 미확정. 긴 부재의 SVG 길이축은 압축 표시하며 DXF는 1:1입니다.',13);
 const cols=[20,80,150,280,410,540,670,790];out+=text(20,451,'구멍',13)+text(80,451,'지름',13)+text(150,451,'A 시작점 거리',13)+text(280,451,'B 끝점 거리',13)+text(410,451,'U 외곽선 거리',13)+text(540,451,'V 외곽선 거리',13)+text(670,451,'관통 방향',13)+text(790,451,'연결부 번호',13);
 const rows=d.holes.length?d.holes.map(h=>[h.id,'Ø'+f(h.diameter_mm),h.edge_coordinates_mm[0]===null?'—':f(h.edge_coordinates_mm[0]),h.edge_coordinates_mm[0]===null?'—':f(d.length_mm-h.local_mm[0]),...h.edge_coordinates_mm.slice(1).map(v=>v===null?'—':f(v)),h.through_axis,h.source_joint_ids.join(', ')]):[['—','천공 없음','','','','','']];
 for(const [i,row]of rows.entries()){const y=476+i*25;out+=line([20,y+7],[1180,y+7],'#d5e0dc');for(let k=0;k<row.length;k++)out+=text(cols[k],y,row[k],k===7?10:12);}
 out+=text(20,height-14,`설계 REV ${d.design_revision??'미지정'} / ${d.scope} / ${d.length_status}`,12);return out+'</svg>';
}
export function dimensionSheetDxf(d){
 const a=[0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1027',9,'$INSUNITS',70,4,9,'$MEASUREMENT',70,1,0,'ENDSEC',0,'SECTION',2,'ENTITIES'],line=(p,q,layer)=>a.push(0,'LINE',8,layer,10,p[0],20,p[1],30,0,11,q[0],21,q[1],31,0),text=(p,s,h=3)=>a.push(0,'TEXT',8,'DIM_TEXT',10,p[0],20,p[1],30,0,40,h,1,String(s));let offset=0;
 text([0,-20],d.id+' / mm 1:1 / geometry and hole centers - draft');
 for(const [i,v]of views.entries()){const w=d.hi[v.x]-d.lo[v.x],h=d.hi[v.y]-d.lo[v.y],to=p=>[offset+p[v.x]-d.lo[v.x],p[v.y]-d.lo[v.y]],seen=new Set();text([offset,h+20],v.name);for(const [p,q]of edges(d)){const x=to(p),y=to(q),k=[x.map(f).join(','),y.map(f).join(',')].sort().join('|');if(seen.has(k))continue;seen.add(k);line(x,y,'OUTLINE_'+i);}for(const hole of d.holes){const p=to(hole.local_mm);if(Math.abs(hole.direction[v.out])>.999999)a.push(0,'CIRCLE',8,'HOLES_'+i,10,p[0],20,p[1],30,0,40,hole.diameter_mm/2);else {const segment=axisSegment(d,hole,v);if(segment)line(to(segment[0]),to(segment[1]),'HOLE_AXIS_'+i);}text([p[0]+2,p[1]+2],hole.id,2.5);}
  line([offset,-8],[offset+w,-8],'DIM');line([offset,-5],[offset,-11],'DIM');line([offset+w,-5],[offset+w,-11],'DIM');text([offset+w/2,-14],['A','U','V'][v.x]+' '+f(w));text([offset+w+5,h/2],['A','U','V'][v.y]+' '+f(h));offset+=w+80;
 }
 let y=-36;for(const h of d.holes){text([0,y],`${h.id} D${f(h.diameter_mm)} A/U/V ${h.edge_coordinates_mm.map(x=>x===null?'THRU':f(x)).join(' / ')} ${h.source_joint_ids.join(',')}`);y-=6;}text([0,y-7],'Centerline/model length. End cuts, fabrication tolerances and structural approval excluded.');a.push(0,'ENDSEC',0,'EOF');return a.join('\n')+'\n';
}
