import {confirmedRoofHoles} from './roof-obstacles.mjs';
import {siteLayout,simpleRing} from './site-layout.mjs';
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function snapPoint(point,rings,tolerance=.35){let best=point,d=tolerance,kind='직접 지정';for(const ring of rings){for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],len=distance(a,b);for(const [q,label]of [[a,'꼭짓점 스냅'],len?[[a[0]+Math.max(0,Math.min(1,((point[0]-a[0])*(b[0]-a[0])+(point[1]-a[1])*(b[1]-a[1]))/(len*len)))*(b[0]-a[0]),a[1]+Math.max(0,Math.min(1,((point[0]-a[0])*(b[0]-a[0])+(point[1]-a[1])*(b[1]-a[1]))/(len*len)))*(b[1]-a[1])],'선분 스냅']:[a,'꼭짓점 스냅']]){const dd=distance(point,q);if(dd<d){best=q;d=dd;kind=label;}}}}return {point:best.slice(),kind,adjustment:distance(point,best)};}
function ridgeOn(p,a,b){const len=distance(a,b),t=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/(len*len),q=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];if(t<=.02||t>=.98||distance(p,q)>Math.max(1,len*.2))throw Error('용마루 끝점은 양쪽 측면 변 중간에 맞추세요.');return q;}
export function splitRoofOutline(points,[a,b]){
 const len=distance(a,b);
 if(!simpleRing(points)||len<.01)throw Error('외곽과 용마루 두 점을 확인하세요.');
 const cross=([x,y])=>((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/len;
 const sides=points.map(p=>Math.abs(cross(p))<1e-7?0:cross(p));
 const cuts=[];
 const vertices=points.flatMap((p,i)=>{
  const j=(i+1)%points.length,q=points[j],u=sides[i],v=sides[j];
  if(u===0)cuts.push(p);
  if(u*v>=0)return [p];
  const t=u/(u-v),cut=p.map((x,k)=>x+t*(q[k]-x));cuts.push(cut);return [p,cut];
 });
 if(cuts.length!==2)throw Error('용마루선이 외곽을 두 곳에서 만나도록 지정하세요.');
 const [first,second]=cuts.map(p=>vertices.indexOf(p)).sort((a,b)=>a-b);
 const parts=[vertices.slice(first,second+1),[...vertices.slice(second),...vertices.slice(0,first+1)]];
 if(parts.some(p=>!simpleRing(p)))throw Error('용마루선이 외곽을 두 면으로 나누지 못했습니다.');
 return {ridge:cuts.sort((p,q)=>(p[0]-q[0])*(b[0]-a[0])+(p[1]-q[1])*(b[1]-a[1])),parts:parts.sort((p,q)=>Math.sign(cross(q[1]))-Math.sign(cross(p[1]))).map(p=>{
  const ordered=[p.at(-1),...p];
  ordered.pop();
  const [u,v,w]=ordered;
  return (v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0])>0
   ?ordered:[v,u,...ordered.slice(2).reverse()];
 })};
}
export function roofFaces(roof){const p=roof.points;if(!simpleRing(p))throw Error('처마 외곽이 교차하거나 겹칩니다. 모서리 순서를 확인하세요.');if(roof.type!=='gable')return [{points:p,holes:confirmedRoofHoles(roof),tilt:roof.tiltA??0,name:'지붕면'}];if(roof.ridgeLine){const {parts}=splitRoofOutline(p,roof.ridgeLine);return parts.map((points,i)=>({points,holes:confirmedRoofHoles(roof),tilt:i?roof.tiltB:roof.tiltA,name:i?'오른쪽 면':'왼쪽 면',ridgeFirst:true}));}if(p.length!==4||roof.ridge?.length!==2)throw Error('박공지붕은 처마 4점과 용마루 2점이 필요합니다.');const [a,b,c,d]=p,r1=ridgeOn(roof.ridge[0],d,a),r2=ridgeOn(roof.ridge[1],b,c);return [{points:[a,b,r2,r1],holes:confirmedRoofHoles(roof),tilt:roof.tiltA??20,name:'지붕면 A'},{points:[d,c,r2,r1],holes:confirmedRoofHoles(roof),tilt:roof.tiltB??20,name:'지붕면 B'}];}
export function facetLayout(face,options){const [a,b]=face.points,angle=Math.atan2(b[1]-a[1],b[0]-a[0]),co=Math.cos(angle),si=Math.sin(angle),tilt=Number(face.tilt),cos=Math.cos(tilt*Math.PI/180);if(!Number.isFinite(tilt)||Math.abs(tilt)>60)throw Error('지붕 경사각은 -60~60도로 입력하세요.');const toLocal=p=>{const x=p[0]-a[0],y=p[1]-a[1];return [x*co+y*si,(-x*si+y*co)/cos]};const local=face.points.map(toLocal);if(!simpleRing(local))throw Error('유효하지 않은 지붕면입니다.');const back=([x,y])=>[a[0]+x*co-y*cos*si,a[1]+x*si+y*cos*co],layout=siteLayout([[[...local,local[0]],...(face.holes||[]).map(h=>{const ring=h.map(toLocal);return [...ring,ring[0]]})]],{...options,mode:'roof',tilt:0});layout.panels=layout.panels.map(p=>({...p,points:p.points.map(back)}));return {...layout,tilt,region:face.points,measurements:local.map((p,i)=>({name:face.name+' 변 '+(i+1),horizontal:distance(face.points[i],face.points[(i+1)%local.length]),slope:distance(p,local[(i+1)%local.length])}))};}
export function scaleRoof(roof,actual){const measured=distance(roof.points[0],roof.points[1]);if(!(actual>0&&Number.isFinite(actual)&&measured>.1))throw Error('확인한 처마 길이를 m로 입력하세요.');const factor=actual/measured;if(factor<.5||factor>2)throw Error('길이가 크게 다릅니다. 모서리와 단위를 다시 확인하세요.');const a=roof.points[0],scale=p=>[a[0]+(p[0]-a[0])*factor,a[1]+(p[1]-a[1])*factor];return {...roof,points:roof.points.map(scale),ridge:roof.ridge?.map(scale),originalPoints:roof.originalPoints||roof.points.map(p=>p.slice()),calibration:{measured,actual,factor,difference:actual-measured,at:new Date().toISOString()}};}

// Inset each convex roof facet on its actual sloping plane.
export function insetFacet(face, setback) {
  const [a,b]=face.points,angle=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(angle),s=Math.sin(angle),ct=Math.cos(face.tilt*Math.PI/180);
  const p=face.points.map(q=>[(q[0]-a[0])*c+(q[1]-a[1])*s,(-(q[0]-a[0])*s+(q[1]-a[1])*c)/ct]);
  const area=p.reduce((sum,q,i)=>{const r=p[(i+1)%p.length];return sum+q[0]*r[1]-r[0]*q[1]},0),sign=Math.sign(area);
  const edges=p.map((q,i)=>{const r=p[(i+1)%p.length],dx=r[0]-q[0],dy=r[1]-q[1],l=Math.hypot(dx,dy);return {p:[q[0]-sign*dy/l*setback,q[1]+sign*dx/l*setback],d:[dx,dy]}});
  const cross=(u,v)=>u[0]*v[1]-u[1]*v[0];
  const out=edges.map((e,i)=>{const prev=edges[(i+edges.length-1)%edges.length],det=cross(prev.d,e.d);if(Math.abs(det)<1e-8)return e.p;const t=cross([e.p[0]-prev.p[0],e.p[1]-prev.p[1]],e.d)/det;return [prev.p[0]+t*prev.d[0],prev.p[1]+t*prev.d[1]]});
  if(!simpleRing(out)||out.some(q=>edges.some(e=>sign*cross(e.d,[q[0]-e.p[0],q[1]-e.p[1]]) < -1e-6)))return [];
  return out.map(([x,y])=>[a[0]+x*c-y*ct*s,a[1]+x*s+y*ct*c]);
}

// A single surveyed horizontal outline, unfolded and lifted with the same basis.
export function roofSurface(face){
 const [a,b]=face.points,dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),c=dx/length,s=dy/length,angle=Number(face.tilt)*Math.PI/180;
 if(!simpleRing(face.points)||!Number.isFinite(angle)||Math.abs(angle)>Math.PI/3)throw Error('지붕 외곽과 경사각을 확인하세요.');
 const horizontal=face.points.map(([x,y])=>[(x-a[0])*c+(y-a[1])*s,-(x-a[0])*s+(y-a[1])*c]),cos=Math.cos(angle),tan=Math.tan(angle),sign=(Math.max(...horizontal.map(p=>p[1]))+Math.min(...horizontal.map(p=>p[1])))>=0?1:-1,rawZ=horizontal.map(p=>p[1]*tan*sign*(face.ridgeFirst?-1:1)),minZ=Math.min(...rawZ);
 const unfolded=horizontal.map(([x,y])=>[x,y/cos]),points3=horizontal.map(([x,y],i)=>[x,y,rawZ[i]-minZ]);
 const area=polygon=>Math.abs(polygon.reduce((v,p,i)=>{const q=polygon[(i+1)%polygon.length];return v+p[0]*q[1]-p[1]*q[0]},0))/2;
 return {origin:a.slice(),basis:{u:[c,s],v:[-s,c]},horizontal,unfolded,points3,worldPoints3:face.points.map(([x,y],i)=>[x,y,points3[i][2]]),horizontalArea:area(horizontal),slopeArea:area(unfolded),rise:Math.max(...rawZ)-minZ,tilt:face.tilt};
}
export function roofSurfaceDiagram(surface){
 const iso=surface.points3.map(([x,y,z])=>[.866*(x-y),.5*(x+y)-z]);
 const panels=[['수평 평면',surface.horizontal],['경사면 전개',surface.unfolded],['3D 지붕',iso]];
 const draw=([title,points],i)=>{const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),minY=Math.min(...ys),w=Math.max(...xs)-minX,h=Math.max(...ys)-minY,k=Math.min(270/Math.max(w,.1),148/Math.max(h,.1));const path=points.map(([x,y])=>[i*320+25+(x-minX)*k,42+(y-minY)*k].join(',')).join(' ');return '<text x="'+(i*320+25)+'" y="23" font-size="15">'+title+'</text><polygon points="'+path+'" fill="#c8e1d7" stroke="#186550" stroke-width="2"/>';};
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 210" width="960" role="img" aria-label="수평 평면, 실제 경사면 전개, 3차원 지붕"><rect width="960" height="210" fill="#f2f7f4"/>'+panels.map(draw).join('')+'</svg>';
}

// Place both planes in a common roof datum; never invent a disconnected ridge.
export function roofAssembly(roof){
 const faces=roofFaces(roof),surfaces=faces.map(roofSurface);
 if(roof.type!=='gable')return {faces,surfaces,offsets:[0]};
 if(faces.some(f=>!Number.isFinite(Number(f.tilt))||Number(f.tilt)<=0||Number(f.tilt)>45))throw Error('박공지붕 두 면의 경사를 0° 초과 45° 이하로 지정하세요.');
 const [a,b]=surfaces;
 if(roof.ridgeLine){const height=Math.max(a.rise,b.rise),offsets=surfaces.map(s=>height-s.rise);return {faces,surfaces:surfaces.map((s,i)=>({...s,eaveOffset:offsets[i],worldPoints3:s.worldPoints3.map(([x,y,z])=>[x,y,z+offsets[i]])})),offsets};}
 const delta0=a.worldPoints3[2][2]-b.worldPoints3[2][2],delta1=a.worldPoints3[3][2]-b.worldPoints3[3][2];
 if(Math.abs(delta0-delta1)>.02)throw Error('용마루 양끝 높이가 맞지 않습니다. 마주 보는 처마선과 용마루 방향을 보정하세요.');
 const offsets=[Math.max(0,-delta0),Math.max(0,delta0)];
 return {faces,surfaces:surfaces.map((s,i)=>({...s,eaveOffset:offsets[i],worldPoints3:s.worldPoints3.map(([x,y,z])=>[x,y,z+offsets[i]])})),offsets};
}
export function roofAssemblyDiagram(assembly){
 const origin=assembly.surfaces[0].worldPoints3[0],polys=assembly.surfaces.map(s=>s.worldPoints3.map(([x,y,z])=>[.866*((x-origin[0])-(y-origin[1])),.5*((x-origin[0])+(y-origin[1]))-z])),all=polys.flat(),minX=Math.min(...all.map(p=>p[0])),minY=Math.min(...all.map(p=>p[1])),w=Math.max(...all.map(p=>p[0]))-minX,h=Math.max(...all.map(p=>p[1]))-minY,k=Math.min(560/Math.max(w,.1),235/Math.max(h,.1)),point=([x,y])=>[20+(x-minX)*k,30+(y-minY)*k].join(',');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 290" role="img" aria-label="공통 용마루를 연결한 지붕 입체도"><rect width="600" height="290" fill="#f2f7f4"/><text x="20" y="20" font-size="14">두 경사면 공통 용마루</text>'+polys.map((p,i)=>'<polygon points="'+p.map(point).join(' ')+'" fill="'+(i?'#b2d4c9':'#d3e7da')+'" stroke="#186550" stroke-width="2"/><text x="'+(20+i*170)+'" y="280" font-size="13">면 '+(i?'B':'A')+' · 처마 기준 '+assembly.offsets[i].toFixed(2)+'m</text>').join('')+'<line x1="'+point(polys[0][assembly.faces[0].ridgeFirst?0:2]).split(',')[0]+'" y1="'+point(polys[0][assembly.faces[0].ridgeFirst?0:2]).split(',')[1]+'" x2="'+point(polys[0][assembly.faces[0].ridgeFirst?1:3]).split(',')[0]+'" y2="'+point(polys[0][assembly.faces[0].ridgeFirst?1:3]).split(',')[1]+'" stroke="#ae662c" stroke-width="3"/></svg>';
}
export function gableFromOutline(roof,fraction=.5,tiltA=25,tiltB=25){
 if(roof.points.length!==4||!(fraction>.02&&fraction<.98))throw Error('박공지붕은 처마 4점과 유효한 용마루 위치가 필요합니다.');
 const [a,b,c,d]=roof.points,lerp=(p,q)=>p.map((x,i)=>x+(q[i]-x)*fraction),next={...roof,type:'gable',ridgeLine:undefined,ridge:[lerp(a,d),lerp(b,c)],tiltA,tiltB,activeFace:0};
 roofAssembly(next);return next;
}

// All views derive from the same surveyed coordinates; only the viewing transform changes.
export function roofDesignViews(assembly,{faceIndex=0,panels=[],frame=null,yaw=45,obstacles=[]}={}){
 const s=assembly.surfaces[faceIndex]||assembly.surfaces[0],offset=assembly.offsets[faceIndex]||0;
 const round=n=>Number(n).toFixed(2), cos=Math.cos(Number(s.tilt)*Math.PI/180);
 const local=([x,y])=>[(x-s.origin[0])*s.basis.u[0]+(y-s.origin[1])*s.basis.u[1],(x-s.origin[0])*s.basis.v[0]+(y-s.origin[1])*s.basis.v[1]];
 const low=s.points3.reduce((a,b)=>a[2]<b[2]?a:b),high=s.points3.reduce((a,b)=>a[2]>b[2]?a:b);
 const grade=(high[2]-low[2])/(high[1]-low[1]||1), roofZ=p=>{const q=local(p);return offset+low[2]+(q[1]-low[1])*grade};
 const panelXY=panels.map(p=>p.points.map(local)), obstacleXY=obstacles.map(o=>({...o,points:o.points.map(local)}));
 const panel3=panels.map(p=>frame&&p.points3?.length?p.points3.map(([x,y,z])=>{const a=frame.u[0]*x+frame.v[0]*y,b=frame.u[1]*x+frame.v[1]*y;return [frame.origin[0]+frame.ex[0]*a+frame.ey[0]*b,frame.origin[1]+frame.ex[1]*a+frame.ey[1]*b,z+offset]}):p.points.map(q=>[...q,roofZ(q)]));
 const bounds=points=>{const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
 const scale=points=>{const [a,b,c,d]=bounds(points);return Math.min(460/Math.max(c-a,.1),230/Math.max(d-b,.1))};
 const common=Math.min(scale(s.horizontal),scale(s.unfolded));
 const project=(points,k)=>{const [a,b,c,d]=bounds(points);return ([x,y])=>[280+(x-(a+c)/2)*k,155+(y-(b+d)/2)*k]};
 const path=(polys,map)=>polys.map(poly=>'M'+poly.map(q=>map(q).map(v=>v.toFixed(2)).join(',')).join('L')+'Z').join('');
 const label=(p,t)=>'<text x="'+p[0]+'" y="'+p[1]+'" text-anchor="middle" font-size="13" fill="#183e34" stroke="white" stroke-width="3" paint-order="stroke">'+t+'</text>';
 const edgeLabels=(points,map)=>points.map((p,i)=>{const q=points[(i+1)%points.length],a=map(p),b=map(q);return label([(a[0]+b[0])/2,(a[1]+b[1])/2-5],round(Math.hypot(q[0]-p[0],q[1]-p[1]))+'m');}).join('');
 const svg=(title,body)=>'<svg viewBox="0 0 560 310" role="img" aria-label="'+title+'"><rect width="560" height="310" fill="#f1f7f4"/>'+body+'</svg>';
 const shape=(polys,map,fill,stroke)=>'<path d="'+path(polys,map)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.4" stroke-linejoin="round"/>';
 const panelShape=(p,map)=>shape(p,map,'#4885ad','#194b69');
 const arrow=(map)=>{if(!s.rise)return '';const a=map(low),b=map([low[0],high[1]]);return '<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="#b76422" stroke-width="2" stroke-dasharray="5 3"/>'+label(b,'높은 쪽 ↑')};
 const obstacleShape=(map,unfold=false)=>obstacleXY.map(o=>shape([o.points.map(([x,y])=>[x,unfold?y/cos:y])],map,o.confirmed?"#e65445":"#ffc34c",o.confirmed?"#b82917":"#d58b00")).join("");
 const flat=project(s.horizontal,common),developed=project(s.unfolded,common);
 const card=(name,sub,diagram)=>'<article class="roof-view"><h4>'+name+'</h4><p>'+sub+'</p>'+diagram+'</article>';
 const ang=Number(yaw)*Math.PI/180, origin=s.origin,iso=([x,y,z])=>{x-=origin[0];y-=origin[1];return [Math.cos(ang)*x-Math.sin(ang)*y,.5*(Math.sin(ang)*x+Math.cos(ang)*y)-z]};
 const roofIso=assembly.surfaces.map(v=>v.worldPoints3.map(iso)),panelIso=panel3.map(p=>p.map(iso)),all=roofIso.concat(panelIso).flat(),map3=project(all,scale(all));
 const depth=p=>p.reduce((sum,[x,y])=>sum+Math.sin(ang)*(x-origin[0])+Math.cos(ang)*(y-origin[1]),0)/p.length;
 const scenes=assembly.surfaces.map((v,i)=>({d:depth(v.worldPoints3),poly:roofIso[i],fill:i===faceIndex?'#c4dfd2':'#e0e6e2',stroke:'#28644e'})).concat(panel3.map((p,i)=>({d:depth(p),poly:panelIso[i],fill:'#4885ad',stroke:'#194b69'}))).sort((a,b)=>a.d-b.d);
 // Draw roof faces first so coplanar module polygons remain legible.
 const body3=scenes.filter(v=>v.stroke==='#28644e').map(v=>shape([v.poly],map3,v.fill,v.stroke)).join('')+scenes.filter(v=>v.stroke==='#194b69').map(v=>shape([v.poly],map3,v.fill,v.stroke)).join('')+assembly.surfaces.map((v,i)=>{const p=v.worldPoints3.reduce((a,b)=>a[2]>b[2]?a:b);return label(map3(iso(p)),(i?'B':'A')+' 최고 +'+round(p[2])+'m')}).join('');
 const az=(Math.atan2(s.basis.v[0]*Math.sign(grade),s.basis.v[1]*Math.sign(grade))*180/Math.PI+360)%360;
 const rows=assembly.surfaces.map((v,i)=>'<tr><td>'+String.fromCharCode(65+i)+'면</td><td>'+round(v.horizontalArea)+'</td><td>'+round(v.slopeArea)+'</td><td>'+round(v.tilt)+'°</td><td>'+round(assembly.offsets[i]||0)+'</td><td>'+round(v.rise+(assembly.offsets[i]||0))+'</td></tr>').join('');
 const edges=s.horizontal.map((p,i)=>{const j=(i+1)%s.horizontal.length,q=s.horizontal[j],r=s.unfolded[i],t=s.unfolded[j];return '<tr><td>'+(i+1)+'–'+(j+1)+'</td><td>'+round(Math.hypot(q[0]-p[0],q[1]-p[1]))+'</td><td>'+round(Math.hypot(t[0]-r[0],t[1]-r[1]))+'</td><td>'+round(Math.abs(s.points3[j][2]-s.points3[i][2]))+'</td></tr>'}).join('');
 return '<p><strong>'+String.fromCharCode(65+faceIndex)+'면 · '+panels.length+'장 표시</strong> · 경사 '+round(s.tilt)+'° · '+(s.rise?'상향 방향 '+round(az)+'° (북 0°, 동 90°)':'평면 · 경사 방향 없음')+' · 높이차 '+round(s.rise)+'m</p><div class="roof-views">'+card('① 수평 평면',round(s.horizontalArea)+'㎡ · 지도 기준 투영',svg('수평 평면',shape([s.horizontal],flat,'#c4dfd2','#28644e')+panelShape(panelXY,flat)+obstacleShape(flat)+edgeLabels(s.horizontal,flat)+arrow(flat)))+card('② 실제 경사면 전개도',round(s.slopeArea)+'㎡ · 평면도와 동일 축척',svg('실제 경사면 전개도',shape([s.unfolded],developed,'#c4dfd2','#28644e')+panelShape(panelXY.map(p=>p.map(([x,y])=>[x,y/cos])),developed)+obstacleShape(developed,true)+edgeLabels(s.unfolded,developed)))+card('③ 3D 지붕·패널','공통 지붕 높이 기준 · 표시 각도 '+yaw+'°',svg('3D 지붕 및 패널',body3))+'</div><p>청색: 패널 · 적색: 제외 확정 · 황색: 영상 후보 · 2D는 수평 투영을 경사면 좌표로 변환한 점유 위치, 3D는 계산된 패널 위치입니다. 높이는 지붕 최저점 기준이며 실측값이 아닙니다.</p><div class="roof-tables"><div><h4>면별 면적·높이</h4><table><thead><tr><th>면</th><th>수평 ㎡</th><th>경사 ㎡</th><th>각도</th><th>처마 m</th><th>최고 m</th></tr></thead><tbody>'+rows+'</tbody></table></div><div><h4>선택면 변별 치수</h4><table><thead><tr><th>변</th><th>수평 m</th><th>실제 m</th><th>높이차 m</th></tr></thead><tbody>'+edges+'</tbody></table></div></div>';
}
