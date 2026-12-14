import {simpleRing} from './site-layout.mjs';
import {splitRoofOutline} from './roof-precision.mjs';
export function ridgeCandidate(points){
 if(!simpleRing(points))throw Error('외곽 좌표 오류');
 let edge=0,longest=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>longest){longest=l;edge=i;}}
 if(longest<.1)throw Error('용마루 기준 길이 부족');
 const a=points[edge],b=points[(edge+1)%points.length],u=[(b[0]-a[0])/longest,(b[1]-a[1])/longest],v=[-u[1],u[0]],q=points.map(p=>[(p[0]-a[0])*u[0]+(p[1]-a[1])*u[1],(p[0]-a[0])*v[0]+(p[1]-a[1])*v[1]]);
 const xs=q.map(x=>x[0]),ys=q.map(x=>x[1]),lo=Math.min(...ys),hi=Math.max(...ys),mid=(lo+hi)/2,world=x=>[a[0]+u[0]*x+v[0]*mid,a[1]+u[1]*x+v[1]*mid],line=[world(Math.min(...xs)-1),world(Math.max(...xs)+1)];
 const {ridge}=splitRoofOutline(points,line);
 let az=(Math.atan2(-v[0],-v[1])*180/Math.PI+360)%360;if(az<90||az>270)az=(az+180)%360;
 return {line:ridge,lengthM:Math.hypot(ridge[1][0]-ridge[0][0],ridge[1][1]-ridge[0][1]),azimuth:az,method:'longest-edge-center-assumption'};
}
export function chooseOutline(reference,proposals,index){
 if(!simpleRing(reference))throw Error('원본 외곽 오류');if(index===0)return reference.map(p=>p.slice());
 const c=proposals[index-1],m=c?.buildingMatch;
 if(!c||!m||m.partial||m.coverage<.75||m.precision<.65||m.areaRatio<.65||m.areaRatio>1.5||!simpleRing(c.points))throw Error('건물 일부 또는 위치 불일치 후보 · 직접 보정 필요');
 return c.points.map(p=>p.slice());
}
export function validateVision(result,n){
 if(!result||!['gable','mono','slab','unknown'].includes(result.type)||!Number.isInteger(result.candidateIndex)||result.candidateIndex<0||result.candidateIndex>n||typeof result.reason!=='string'||result.reason.length>600)throw Error('영상 API 응답 형식 오류');
 if(!Array.isArray(result.ridge)||![0,2].includes(result.ridge.length)||!result.ridge.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1)))throw Error('용마루 응답 좌표 오류');
 return result;
}
