import {siteLayout,simpleRing} from './site-layout.mjs';
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function snapPoint(point,rings,tolerance=.35){let best=point,d=tolerance,kind='직접 지정';for(const ring of rings){for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],len=distance(a,b);for(const [q,label]of [[a,'꼭짓점 스냅'],len?[[a[0]+Math.max(0,Math.min(1,((point[0]-a[0])*(b[0]-a[0])+(point[1]-a[1])*(b[1]-a[1]))/(len*len)))*(b[0]-a[0]),a[1]+Math.max(0,Math.min(1,((point[0]-a[0])*(b[0]-a[0])+(point[1]-a[1])*(b[1]-a[1]))/(len*len)))*(b[1]-a[1])],'선분 스냅']:[a,'꼭짓점 스냅']]){const dd=distance(point,q);if(dd<d){best=q;d=dd;kind=label;}}}}return {point:best.slice(),kind,adjustment:distance(point,best)};}
function ridgeOn(p,a,b){const len=distance(a,b),t=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/(len*len),q=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];if(t<=.02||t>=.98||distance(p,q)>Math.max(1,len*.2))throw Error('용마루 끝점은 양쪽 측면 변 중간에 맞추세요.');return q;}
export function roofFaces(roof){const p=roof.points;if(!simpleRing(p))throw Error('처마 외곽이 교차하거나 겹칩니다. 모서리 순서를 확인하세요.');if(roof.type!=='gable')return [{points:p,holes:roof.holes||[],tilt:roof.tiltA??0,name:'지붕면'}];if(p.length!==4||roof.ridge?.length!==2)throw Error('박공지붕은 처마 4점과 용마루 2점이 필요합니다.');const [a,b,c,d]=p,r1=ridgeOn(roof.ridge[0],d,a),r2=ridgeOn(roof.ridge[1],b,c);return [{points:[a,b,r2,r1],tilt:roof.tiltA??20,name:'지붕면 A'},{points:[d,c,r2,r1],tilt:roof.tiltB??20,name:'지붕면 B'}];}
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
 const horizontal=face.points.map(([x,y])=>[(x-a[0])*c+(y-a[1])*s,-(x-a[0])*s+(y-a[1])*c]),cos=Math.cos(angle),tan=Math.tan(angle),sign=(Math.max(...horizontal.map(p=>p[1]))+Math.min(...horizontal.map(p=>p[1])))>=0?1:-1,rawZ=horizontal.map(p=>p[1]*tan*sign),minZ=Math.min(...rawZ);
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
