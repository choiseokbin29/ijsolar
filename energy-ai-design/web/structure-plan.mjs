import {packRows,choosePrefix} from './shadow-row-packing.mjs';
const shadowPackingCache=new Map();
import {fits} from './pv-layout.mjs';
import {roofSurface} from './roof-precision.mjs';
const rad=d=>d*Math.PI/180;
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1];
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
export function hull(points){const p=points.map(p=>p.slice()).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;const build=a=>{const r=[];for(const q of a){while(r.length>1&&cross(r.at(-2),r.at(-1),q)<=1e-9)r.pop();r.push(q)}return r};return [...build(p).slice(0,-1),...build(p.reverse()).slice(0,-1)];}
export function polygonsOverlap(a,b){for(const r of [a,b])for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],axis=[q[1]-p[1],p[0]-q[0]],aa=a.map(v=>dot(v,axis)),bb=b.map(v=>dot(v,axis));if(Math.max(...aa)<=Math.min(...bb)+1e-7||Math.max(...bb)<=Math.min(...aa)+1e-7)return false}return true;}
// Feasible lower-left origins of a whole packed rectangle, inset from each
// actual edge. This handles slightly skewed API quadrilaterals without
// retreating every tier or rejecting an otherwise usable building.
function frontAnchor(poly,width,depth,setback,all=false,minY=-Infinity){
 const area=poly.reduce((n,p,i)=>{const q=poly[(i+1)%poly.length];return n+p[0]*q[1]-p[1]*q[0]},0),sign=Math.sign(area),xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),left=Math.min(...xs)+setback,right=Math.max(...xs)-setback-width,bottom=Math.max(Math.min(...ys)+setback,minY),top=Math.max(...ys)-setback-depth;
 if(right<left-1e-7||top<bottom-1e-7)return null;
 let feasible=[[left,bottom],[right,bottom],[right,top],[left,top]];
 for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);if(l<1e-9)continue;
  const a=-sign*dy/l,b=sign*dx/l,c=a*p[0]+b*p[1]+setback-Math.min(0,a*width)-Math.min(0,b*depth);
  const next=[];for(let j=0;j<feasible.length;j++){const u=feasible[j],v=feasible[(j+1)%feasible.length],du=a*u[0]+b*u[1]-c,dv=a*v[0]+b*v[1]-c,insideU=du>=-1e-9,insideV=dv>=-1e-9;if(insideU)next.push(u);if(insideU!==insideV){const t=du/(du-dv);next.push([u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])]);}}
  feasible=next;if(!feasible.length)return null;
 }
 return all?feasible:feasible.sort((a,b)=>a[1]-b[1]||a[0]-b[0])[0]||null;
}
// Search actual-edge contact candidates for concave outlines and holes. Every
// returned rectangle is independently checked against the unchanged polygon.
function containedAnchor(poly,holes,width,depth,setback,minY=-Infinity){
 const boundary=[...([poly,...holes].map(r=>r[0].every((v,i)=>v===r.at(-1)[i])?r:[...r,r[0]]))];
 const fast=frontAnchor(poly,width,depth,setback,false,minY);
 if(fast&&fits(boundary,[...fast,width,depth],setback))return fast;
 const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),left=Math.min(...xs)+setback,right=Math.max(...xs)-setback-width,bottom=Math.max(Math.min(...ys)+setback,minY),top=Math.max(...ys)-setback-depth;
 if(right<left-1e-7||top<bottom-1e-7)return null;
 const lines=[[1,0,left],[1,0,right],[0,1,bottom],[0,1,top]],candidates=[];
 for(const ring of boundary){const area=ring.slice(0,-1).reduce((sum,p,i)=>sum+p[0]*ring[i+1][1]-ring[i+1][0]*p[1],0),sign=Math.sign(area);for(let i=1;i<ring.length;i++){const p=ring[i-1],q=ring[i],dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy);if(len<1e-9)continue;const a=-sign*dy/len,b=sign*dx/len;for(const side of [1,-1])lines.push([a,b,a*p[0]+b*p[1]+side*setback-Math.min(0,a*width)-Math.min(0,b*depth)]);}}
 for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){const [a,b,c]=lines[i],[d,e,f]=lines[j],det=a*e-b*d;if(Math.abs(det)<1e-9)continue;const x=(c*e-b*f)/det,y=(a*f-c*d)/det;if(x>=left-1e-7&&x<=right+1e-7&&y>=bottom-1e-7&&y<=top+1e-7)candidates.push([x,y]);}
 candidates.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 for(const point of candidates)if(fits(boundary,[...point,width,depth],setback))return point;
 return null;
}
function finite(name,value,min,max){const n=Number(value);if(!Number.isFinite(n)||n<min||n>max)throw Error(`${name}: ${min}~${max} 범위로 입력하세요.`);return n;}
export const defaultStructure={enabled:true,reserveShadow:true,steelDensity:7850,steelPriceKg:2000,boltUnitPrice:1000,maxPostHeight:0,maxMaterialLength:0,kernelToleranceMm:0.001,fabricationClearanceMm:1,solidMembers:false,jointSolids:false,memberRoll:0,plateWidth:220,plateLength:220,plateThickness:10,boltDiameter:12,boltLength:60,boltEdge:30,holeDiameter:14,weldSize:4,elevation:0,autoMembers:true,railOffset:.20,tiers:2,axis:'depth',reverse:false,panelTilt:15,roofTilt:0,frontHeight:.5,postSpacing:2.8,baseSpacing:3,railSpacing:1.2,minAisle:.1,opacity:.28,mode:'new',baseDepth:.100,railDepth:.075,baseSection:'각관 100 × 100 × 2.8T',railSection:'C-75 × 45 × 15 × 2.8T',postSection:'각관 100 × 100 × 2.8T',braceSection:'각관 40 × 40 × 2.3T',useBrace:false,baseFrame:true,fasteningMode:'bolt',showConnections:true,connectorJ1:'socket',connectorJ2:'through',connectorJ4:'socket-l',foundationMode:'auto',bracketClearance:1,connectorInsertion:140,clampRailOverhang:40};
export function structurePlan(roof,options,settings={}){
 const cfg={...defaultStructure,...settings},receiverPlane=cfg.layoutAlgorithm==='shadow-pack-v3',modern=receiverPlane||cfg.layoutAlgorithm==='shadow-pack-v2';if(receiverPlane){cfg.moduleOrientation=cfg.moduleOrientation||'portrait';if(!['portrait','landscape'].includes(cfg.moduleOrientation))throw Error('패널 긴 변/짧은 변 방향을 선택하세요.');if(!['continuous','repeated','stairs'].includes(cfg.layoutMode))throw Error('높이 구성 방식을 선택하세요.');if(cfg.layoutMode==='stairs'&&cfg.mode==='direct')throw Error('계단식은 지붕 직접 부착 방식으로 구성할 수 없습니다.');if(cfg.layoutMode==='stairs')cfg.stairRise=finite('단별 상승 높이',cfg.stairRise??.3,.01,5);}for(const [key,section] of [['baseDepth',cfg.baseSection],['railDepth',cfg.railSection]]){const h=Number(String(section).match(/\d+(?:\.\d+)?/)?.[0]);if(h>0)cfg[key]=h/1000;}const tiers=Number(cfg.tiers);if(!Number.isSafeInteger(tiers)||tiers<1)throw Error('단 수는 정수로 입력하세요.');
 const angle=finite('패널 경사',cfg.panelTilt,0,60),roofTilt=finite('지붕 경사',cfg.roofTilt,-45,45),defaultFront=finite('앞기둥/기존 베이스 높이',cfg.frontHeight,0,10),postSpacing=finite('기둥 가로 간격',cfg.postSpacing,.3,8),baseSpacing=finite('베이스 지지 간격',cfg.baseSpacing,.3,8),railSpacing=finite('C형강 간격',cfg.railSpacing,.2,4),aisle=finite('최소 단 간격',cfg.minAisle,0,5),width=finite('패널 폭',receiverPlane&&cfg.moduleOrientation==='landscape'?options.length:options.width,.1,4),length=finite('패널 길이',receiverPlane&&cfg.moduleOrientation==='landscape'?options.width:options.length,.1,5),gap=finite('패널 간격',options.gap,0,1),setback=finite('가장자리 이격',options.setback,0,5),baseDepth=finite('베이스 높이',cfg.baseDepth,.01,.5),railDepth=finite('C형강 높이',cfg.railDepth,.01,.5),watts=finite('패널 출력',options.watts,1,2000);
 if(!['new','reuse','direct'].includes(cfg.mode))throw Error('구조물 방식을 확인하세요.');
 const origin=roof.points[0],end=roof.points[1],t=adjacentAngle(Math.atan2(end[1]-origin[1],end[0]-origin[0]),roof.axisRetry),ex=[Math.cos(t),Math.sin(t)],ey=[-ex[1],ex[0]],r=roof.points.map(p=>[dot([p[0]-origin[0],p[1]-origin[1]],ex),dot([p[0]-origin[0],p[1]-origin[1]],ey)]),ys=r.map(p=>p[1]);
 const surfaceModel=roofSurface({points:roof.points[0].every((x,i)=>x===roof.points.at(-1)[i])?roof.points.slice(0,-1):roof.points,tilt:roofTilt,ridgeFirst:roof.ridgeFirst}),roofSign=(Math.max(...ys)+Math.min(...ys))>=0?1:-1,roofGradient=roofSign*Math.tan(rad(roofTilt))*(roof.ridgeFirst?-1:1),roofMin=Math.min(...ys.map(y=>roofGradient*y));
 // v is the front-to-rear ramp direction. The building's first edge defines width.
 let u=cfg.axis==='width'?[0,1]:[1,0],v=cfg.axis==='width'?[1,0]:[0,1];if(receiverPlane&&cfg.panelAzimuth!==undefined){const az=rad(finite('패널 방위각',cfg.panelAzimuth,0,360)),worldV=[-Math.sin(az),-Math.cos(az)],worldU=[-Math.cos(az),Math.sin(az)];u=[dot(worldU,ex),dot(worldU,ey)];v=[dot(worldV,ex),dot(worldV,ey)];}if(cfg.reverse)v=v.map(x=>-x);
 const to=xy=>[dot(xy,u),dot(xy,v)],back=([x,y])=>[x*u[0]+y*v[0],x*u[1]+y*v[1]],local=r.map(to),xs=local.map(p=>p[0]),vs=local.map(p=>p[1]),loU=Math.min(...xs)+setback,hiU=Math.max(...xs)-setback,loV=Math.min(...vs)+setback,hiV=Math.max(...vs)-setback,span=hiV-loV;
 const northBuilding=[ex[1],ey[1]],north=[dot(northBuilding,u),dot(northBuilding,v)],baseZ=([x,y])=>roofGradient*back([x,y])[1]-roofMin,world=([x,y])=>{const b=back([x,y]);return [origin[0]+b[0]*ex[0]+b[1]*ey[0],origin[1]+b[0]*ex[1]+b[1]*ey[1]]};
 const roofAlongV=roofGradient*v[1],roofAlongU=roofGradient*u[1],tangent=Math.tan(rad(angle));
 if(cfg.mode==='direct'&&((Math.abs(tangent-roofAlongV)>.001||Math.abs(roofAlongU)>.001)))throw Error('C형강 직접 설치는 패널 각도를 선택 방향의 지붕 경사와 맞춰야 합니다. 각도를 조정하거나 기존 베이스 활용을 선택하세요.');
 const den=Math.tan(rad(30))+roofGradient*northBuilding[1];if(den<=.05)throw Error('입력 지붕 경사에서 30° 남중 그림자 투영을 계산할 수 없습니다. 지붕 경사와 방향을 확인하세요.');
 const slopeGap=receiverPlane?gap*Math.cos(rad(angle)):gap,ph=length*Math.cos(rad(angle)),pitch=ph+slopeGap,cols=Math.floor((hiU-loU+gap)/(width+gap)),maxRows=Math.floor((span/tiers+slopeGap)/pitch),maxTotalRows=Math.floor((span+slopeGap)/pitch);
 if(cols<1||(modern?maxTotalRows:maxRows)<1)throw Error('지정한 단 수와 이격거리 안에 패널 한 열이 들어가지 않습니다. 단 수 또는 조건을 조정하세요.');
 if(!modern&&cols*maxRows*tiers>4000)throw Error('작업본은 패널 4,000장 이하로 계산합니다.');
 const close=ring=>{const a=ring.map(p=>p.slice());if(a.length&&a[0].some((v,i)=>v!==a.at(-1)[i]))a.push(a[0].slice());return a};
 const holes=(roof.holes||[]).map(h=>close(h.map(p=>to([dot([p[0]-origin[0],p[1]-origin[1]],ex),dot([p[0]-origin[0],p[1]-origin[1]],ey)]))));
 const boundary=[close(local),...holes];let chosen;
 const initialCols=cols,anchorCache=new Map();
 const packedAnchor=depth=>{const key=String(depth);if(anchorCache.has(key))return anchorCache.get(key);let point=null;for(let count=initialCols;count>=1;count--){point=containedAnchor(local,holes,count*width+(count-1)*gap,depth,setback);if(point)break;}anchorCache.set(key,point);return point;};
 const make=(rowCounts,packed=false)=>{const step=span/tiers,blocks=[],packedRows=Array.isArray(rowCounts)?rowCounts.reduce((a,b)=>a+b,0):rowCounts*tiers,totalWidth=cols*width+(cols-1)*gap,anchor=packed?packedAnchor(packedRows*ph+(packedRows-1)*slopeGap):null;if(packed&&!anchor)return null;let nextV=packed?anchor[1]:loV;for(let i=0;i<tiers;i++){
   const rows=Array.isArray(rowCounts)?rowCounts[i]:rowCounts,depth=rows*ph+(rows-1)*slopeGap;
   const front=finite("단별 전면 높이",cfg.tierOverrides?.[i]?.frontHeight??defaultFront,0,10);
   const startV=packed?nextV:loV+i*step+(step-depth)/2;nextV=startV+depth+gap;
   // Find the longest continuous supportable strip in this tier.
   let best=null,run=null;
   for(let col=0;col<initialCols;col++){
    const x=(packed?anchor[0]:loU)+col*(width+gap),ok=fits(boundary,[x,startV,width,depth],setback);
    if(ok){if(!run)run={x,count:0};const count=run.count+1,w=count*width+(count-1)*gap;if(fits(boundary,[run.x,startV,w,depth],setback)){run.count=count}else run={x,count:1};if(!best||run.count>best.count)best={...run};}else run=null;
   }
   if(!best)return null;
   const cols=best.count,startU=best.x,totalWidth=cols*width+(cols-1)*gap,rect=[startU,startV,totalWidth,depth];
   if(front+depth*(tangent-roofAlongV)<-.000001||Number(cfg.maxPostHeight||0)&&Math.max(front,front+depth*(tangent-roofAlongV))+Math.abs(roofAlongU)*totalWidth>Number(cfg.maxPostHeight)+1e-8)return null;
   const stack=cfg.mode==='direct'?railDepth:baseDepth+railDepth,frontZ=cfg.mode==='direct'?0:front;
   const frontBase=Math.max(baseZ([startU,startV]),baseZ([startU+totalWidth,startV])),z=(x,y)=>frontBase+frontZ+stack+(y-startV)*tangent;
   const corners=[[startU,startV],[startU+totalWidth,startV],[startU+totalWidth,startV+depth],[startU,startV+depth]],points3=corners.map(([x,y])=>[x,y,z(x,y)]);
   const shadow=hull([...corners,...points3.map(([x,y,z])=>{const d=Math.max(0,(z-baseZ([x,y]))/den);return [x+north[0]*d,y+north[1]*d]})]);
   const block={index:i,rows,cols,rect,corners,points3,shadow,z,frontPost:front+Math.abs(roofAlongU)*totalWidth,rearPost:front+depth*(tangent-roofAlongV)+Math.abs(roofAlongU)*totalWidth,panels:[]};
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){const x=startU+col*(width+gap),y=startV+row*pitch,points=[[x,y],[x+width,y],[x+width,y+ph],[x,y+ph]];block.panels.push({points:points.map(world),points3:points.map(([x,y])=>[x,y,z(x,y)]),tier:i,roof:0,face:i});}
   blocks.push(block);
 }
 for(let i=0;i<blocks.length;i++)for(let j=0;j<blocks.length;j++)if(i!==j){if(cfg.reserveShadow&&polygonsOverlap(blocks[i].shadow,blocks[j].corners))return null;const a=blocks[i].rect,b=blocks[j].rect;if(cfg.reserveShadow&&i<j&&b[1]-(a[1]+a[3])<aisle-1e-7)return null;}
 return blocks;};
 // New panel-first row packing. The legacy solver remains for older saved projects.
 if(modern){
  const {tiers:ignoredTiers,autoTiers:ignoredAuto,...packingCfg}=cfg,key=JSON.stringify([roof,options,packingCfg]);let variants=shadowPackingCache.get(key);
  const theta=rad(angle),lift=(cfg.fasteningMode==='clamp'||cfg.connectorJ2==='angle')?(railDepth+(cfg.mode==='direct'?0:baseDepth/2))*(1-Math.cos(theta)):0,frame=cfg.fasteningMode==='clamp'?finite('패널 프레임 높이 mm',cfg.j3Frame??35,20,60)/1000:0,delta=[-Math.sin(theta)*(lift+frame),Math.cos(theta)*(lift+frame)];
  // At a fixed V, all contact origins of an axis-aligned module strip are tested.
  const strip=(rows,y,preferredX)=>{const depth=rows*ph+(rows-1)*slopeGap,find=count=>{const w=count*width+(count-1)*gap,left=loU,right=hiU-w,candidates=[left,right,...(Number.isFinite(preferredX)?[preferredX]:[])];if(right<left-1e-7)return null;for(const ring of boundary)for(let j=1;j<ring.length;j++){const p=ring[j-1],q=ring[j],dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy);if(len<1e-9)continue;const a=-dy/len,b=dx/len;if(Math.abs(a)>1e-9)for(const side of [-1,1]){const c=a*p[0]+b*p[1]+side*setback-Math.min(0,a*w)-Math.min(0,b*depth);candidates.push((c-b*y)/a,(c-b*(y+delta[0]))/a);}}for(const x of candidates.sort((a,b)=>a-b))if(x>=left-1e-7&&x<=right+1e-7&&fits(boundary,[x,y,w,depth],setback)&&fits(boundary,[x,y+delta[0],w,depth],setback))return {x,count,width:w};return null;};let low=1,high=initialCols,best=null;while(low<=high){const mid=Math.floor((low+high)/2),found=find(mid);if(found){best=found;low=mid+1;}else high=mid-1;}return best;};
  const blockAt=(i,rows,startV,preferredX)=>{const best=strip(rows,startV,preferredX);if(!best)return null;const depth=rows*ph+(rows-1)*slopeGap,front=finite('단별 전면 높이',Number(cfg.tierOverrides?.[i]?.frontHeight??defaultFront)+(receiverPlane&&cfg.layoutMode==='stairs'?i*cfg.stairRise:0),0,receiverPlane&&cfg.layoutMode==='stairs'?100:10),rear=front+depth*(tangent-roofAlongV);if(rear<-.000001||Number(cfg.maxPostHeight||0)&&Math.max(front,rear)+Math.abs(roofAlongU)*best.width>Number(cfg.maxPostHeight)+1e-8)return null;const stack=cfg.mode==='direct'?railDepth:baseDepth+railDepth,frontZ=cfg.mode==='direct'?0:front,x=best.x,w=best.width,frontBase=Math.max(baseZ([x,startV]),baseZ([x+w,startV])),z=(u,y)=>frontBase+frontZ+stack+(y-startV)*tangent,corners=[[x,startV],[x+w,startV],[x+w,startV+depth],[x,startV+depth]],points3=corners.map(([x,y])=>[x,y,z(x,y)]),actual=points3.map(([x,y,z])=>[x,y+delta[0],z+delta[1]]),footprint=hull([...corners,...actual.map(p=>p.slice(0,2))]),projectedSurface=hull(actual.map(([x,y,z])=>{const d=(z-baseZ([x,y]))/den;return [x+north[0]*d,y+north[1]*d]})),shadow=receiverPlane?projectedSurface:hull([...footprint,...projectedSurface]),panels=[];for(let row=0;row<rows;row++)for(let col=0;col<best.count;col++){const u=x+col*(width+gap),v=startV+row*pitch,points=[[u,v],[u+width,v],[u+width,v+ph],[u,v+ph]];panels.push({points:points.map(world),points3:points.map(([x,y])=>[x,y,z(x,y)]),tier:i,roof:0,face:i});}return {index:i,rows,cols:best.count,rect:[x,startV,w,depth],corners,points3,footprint,shadow,projectedSurface,z,frontPost:front+Math.abs(roofAlongU)*w,rearPost:rear+Math.abs(roofAlongU)*w,panels};};
  if(!variants){
   const anchor=(rows,floor,minCols=1)=>{const depth=rows*ph+(rows-1)*slopeGap,margin=Math.max(0,-delta[0]);let lo=1,hi=Math.min(initialCols,minCols),best=null;while(lo<=hi){const n=Math.floor((lo+hi)/2),w=n*width+(n-1)*gap,point=containedAnchor(local,holes,w,depth+Math.abs(delta[0]),setback,floor-margin);if(point){best=[point[0],point[1]+margin];lo=n+1;}else hi=n-1;}return best;};
   variants=[];
   if(cfg.layoutMode==='continuous'){const fixed=receiverPlane?finite('한 경사면 패널 수 (0=자동)',cfg.panelsPerRack??2,0,8):0;if(!Number.isSafeInteger(fixed))throw Error('한 경사면 패널 수는 정수로 입력하세요.');for(const rows of fixed?[fixed]:Array.from({length:maxTotalRows},(_,i)=>maxTotalRows-i)){const point=anchor(rows,loV,initialCols);if(point){const b=blockAt(0,rows,point[1],point[0]);if(b)variants.push([b]);}}}
   else{const rows=finite('반복 줄 경사방향 패널 수',cfg.panelsPerRack??2,1,8);if(!Number.isSafeInteger(rows))throw Error('반복 줄 패널 수는 1~8 정수로 입력하세요.');for(const minCols of [...new Set([1,Math.max(1,Math.floor(initialCols/2)),initialCols])]){const blocks=packRows({rows,makeBlock:blockAt,anchor,lo:loV,hi:hiV,aisle,shadow:cfg.reserveShadow,receiverPlane,minCols});if(blocks.length)variants.push(blocks);}}
   shadowPackingCache.set(key,variants);if(shadowPackingCache.size>12)shadowPackingCache.delete(shadowPackingCache.keys().next().value);
  }
  const selection=choosePrefix(variants,tiers,cfg.autoTiers===true);if(selection)chosen=selection.map(b=>({...b,panels:b.panels.map(p=>({...p,points:p.points.map(q=>[...q]),points3:p.points3.map(q=>[...q])}))}));
  if(!chosen)throw Error('선택한 줄 수·한 줄 패널 수·30° 음영·경계를 만족하는 반복 배치가 없습니다.');
  cfg.tiers=chosen.length;cfg.packingCapacity=Math.max(...variants.map(v=>v.length));
 }else{
 // Maximise whole portrait rows while reserving roof-plane shadow clearance.
 if(cfg.reserveShadow){for(let rows=maxRows;rows>=1;rows--){const blocks=make(rows);if(blocks){chosen=blocks;break}}}else{let bestCount=0;for(let total=maxTotalRows;total>=tiers;total--){const rows=Array.from({length:tiers},(_,i)=>Math.floor(total/tiers)+(i<total%tiers?1:0)),blocks=make(rows,true);if(blocks){const count=blocks.reduce((n,b)=>n+b.panels.length,0);if(count>bestCount){chosen=blocks;bestCount=count;}if(bestCount===initialCols*maxTotalRows)break;}}}
 }
 if(!chosen)throw Error('30° 남중 그림자·기둥 길이·경계를 만족하는 배치가 없습니다. 단 수, 앞기둥 높이 또는 각도를 낮추세요.');
 const railOffset=finite('C형강 지지 위치 비율',cfg.railOffset,.10,.40);
 const members=[],posts=[],panels=chosen.flatMap(b=>b.panels);if(panels.length>4000)throw Error('작업본은 패널 4,000장 이하로 계산합니다.');const stations=(start,len,pitch)=>{const count=Math.max(1,Math.ceil(len/pitch));return Array.from({length:count+1},(_,i)=>start+len*i/count)};
 for(const b of chosen){const [x,y,w,d]=b.rect,us=stations(x,w,cfg.autoMembers?2*(width+gap):postSpacing),vs=stations(y,d,cfg.autoMembers?2*pitch:baseSpacing),cs=Array.from({length:b.rows},(_,row)=>[y+row*pitch+ph*railOffset,y+row*pitch+ph*(1-railOffset)]).flat();
 if(cfg.mode==='new')for(const u of us)for(const v of vs){const foot=baseZ([u,v]),top=b.z(u,v)-baseDepth-railDepth;posts.push({tier:b.index,length:top-foot,a:[u,v,foot],b:[u,v,top],section:cfg.postSection});}
 if(cfg.mode!=='direct')for(const u of us)members.push({kind:'base',tier:b.index,a:[u,y,b.z(u,y)-railDepth-baseDepth/2],b:[u,y+d,b.z(u,y+d)-railDepth-baseDepth/2],section:cfg.baseSection});
 if(cfg.baseFrame&&cfg.mode!=='direct')for(const edge of [y,y+d])for(let j=1;j<us.length;j++){const half=Number(String(cfg.baseSection).match(/\d+(?:\.\d+)?/g)?.[1]||100)/2000,left=us[j-1]+half,right=us[j]-half;if(right>left)members.push({kind:'base',role:'frame-tie',tier:b.index,a:[left,edge,b.z(left,edge)-railDepth-baseDepth/2],b:[right,edge,b.z(right,edge)-railDepth-baseDepth/2],section:cfg.baseSection});}
 if(cfg.useBrace&&cfg.mode==='new'){for(const edge of [y,y+d]){const left=us[0],right=us[1];if(right!==undefined){members.push({kind:'brace',tier:b.index,a:[left,edge,baseZ([left,edge])],b:[right,edge,b.z(right,edge)-baseDepth-railDepth],section:cfg.braceSection});members.push({kind:'brace',tier:b.index,a:[right,edge,baseZ([right,edge])],b:[left,edge,b.z(left,edge)-baseDepth-railDepth],section:cfg.braceSection});}}}
 for(const v of cs){const rotated=cfg.fasteningMode==='clamp'||cfg.connectorJ2==='angle',theta=angle*Math.PI/180,n=[0,-Math.sin(theta),Math.cos(theta)],lift=rotated?(railDepth+(cfg.mode==='direct'?0:baseDepth/2))*(1-Math.cos(theta)):0,over=cfg.fasteningMode==='clamp'?finite('클램프 C형강 끝단 여유 mm',cfg.clampRailOverhang,35,100)/1000:0,a=[x-over,v+n[1]*lift,b.z(x,v)+n[2]*lift],z=[x+w+over,v+n[1]*lift,b.z(x+w,v)+n[2]*lift];members.push({kind:'rail',tier:b.index,a:rotated?a.map((q,i)=>q-n[i]*railDepth/2):[a[0],a[1],a[2]-railDepth/2],b:rotated?z.map((q,i)=>q-n[i]*railDepth/2):[z[0],z[1],z[2]-railDepth/2],support_a:a,support_b:z,roll_deg:rotated?angle:0,section:cfg.railSection});}
 }
 if(cfg.fasteningMode==='clamp'||cfg.connectorJ2==='angle'){const theta=angle*Math.PI/180,lift=(railDepth+(cfg.mode==='direct'?0:baseDepth/2))*(1-Math.cos(theta)),n=[0,-Math.sin(theta),Math.cos(theta)];for(const p of panels)p.points3=p.points3.map(q=>q.map((x,i)=>x+n[i]*lift));}
 if(cfg.fasteningMode==='clamp'){const theta=angle*Math.PI/180,H=finite('패널 프레임 높이 mm',cfg.j3Frame??35,20,60)/1000,n=[0,-Math.sin(theta),Math.cos(theta)];for(const p of panels){p.frameBottomPoints3=p.points3.map(q=>[...q]);p.points3=p.points3.map(q=>q.map((x,i)=>x+n[i]*H));}}
 for(const p of panels)p.points=p.points3.map(q=>world(q.slice(0,2)));
 const panelArea=panels.length*width*length,footArea=chosen.reduce((s,b)=>s+b.rect[2]*b.rect[3],0);
 return {template:{id:'selected-surface',name:'選択'.replace('選択','선택 영역 구조물')},parameters:{...cfg,tilt:angle,height:defaultFront,moduleWidth:width*1000,moduleLength:length*1000,setback,gap:gap*1000},panels,kw:panels.length*watts/1000,watts,mode:'roof',buildings:[],regions:chosen.map(b=>b.corners.map(world)),ridges:[],insets:[],opacity:Math.max(.08,Math.min(.6,Number(cfg.opacity)||.28)),faceSummary:chosen.map(b=>({name:`${b.index+1}단`,tilt:angle,count:b.panels.length,kw:b.panels.length*watts/1000})),measurements:[],roofSurfaces:[surfaceModel],structure:{roofSurface:surfaceModel,packing:modern?{algorithm:cfg.layoutAlgorithm,shadowReference:receiverPlane?'panel-to-panel':'roof-conservative',moduleOrientation:cfg.moduleOrientation||'portrait',stairRise_m:cfg.layoutMode==='stairs'?cfg.stairRise:0,mode:cfg.layoutMode,axis:cfg.axis,panelsPerRack:cfg.layoutMode==='continuous'&&!receiverPlane?'자동':cfg.panelsPerRack??2,solarAltitude:30,northLocal:north,reserveShadow:!!cfg.reserveShadow,method:receiverPlane?'겨울철 남중고도 30° / 패널 면의 광선 투영 겹침을 해소하는 간격':'지붕면 보수 투영 / 경계 접촉 후보·폭 탐색',rows:chosen.map((b,i)=>({row:i+1,panelsAlongSlope:b.rows,columns:b.cols,panels:b.panels.length,depth_m:b.rect[3],frontPost_m:b.frontPost,rearPost_m:b.rearPost,heightIncrement_m:receiverPlane&&cfg.layoutMode==='stairs'?i*cfg.stairRise:0,gapBefore_m:i?b.rect[1]-chosen[i-1].rect[1]-chosen[i-1].rect[3]:null,pitchBefore_m:i?b.rect[1]-chosen[i-1].rect[1]:null,rearShadow_m:Math.max(0,Math.max(...b.shadow.map(p=>p[1]))-b.rect[1]-b.rect[3]),frontShadow_m:Math.max(0,b.rect[1]-Math.min(...b.shadow.map(p=>p[1])))}))}:null,frame:{origin,ex,ey,u,v},cfg:{...cfg,panelTilt:angle,roofSource:roof.source==='api'?(roof.corrected?'API 보정선':'API 임시선'):roof.source==='manual'?'직접 지정선':roof.source==='photo-auto'?'사진 검출선':'입력 좌표'},blocks:chosen.map(({z,...b})=>({...b,shadowWorld:b.shadow.map(world)})),posts,members,roof:local.map(([x,y])=>[x,y,baseZ([x,y])]),inset:(frontAnchor(local,0,0,setback,true)||[]).map(([x,y])=>[x,y,baseZ([x,y])]),setback,sunAltitude:30,north,postCount:posts.length,panelArea,footArea,totalBaseLength:members.filter(m=>m.kind==='base').reduce((s,m)=>s+Math.hypot(...m.a.map((v,i)=>v-m.b[i])),0),totalRailLength:members.filter(m=>m.kind==='rail').reduce((s,m)=>s+Math.hypot(...m.a.map((v,i)=>v-m.b[i])),0),warning:receiverPlane?'겨울철 남중고도 30° 정남 태양 / 패널 면끼리의 가림 검사. 배열 방위·지붕 경사를 반영하며 오전·오후 및 주변 장애물은 별도입니다.':cfg.reserveShadow?'30° 남중·정남 태양, 도면 북쪽 기준. 그림자를 지붕면에 투영해 간격을 확보한 보수적 배치입니다. 오전·오후 음영, 주변 장애물, 구조 안전은 별도 검토합니다.':'최대 채움 · 외곽 이격을 적용하고 단 사이에는 패널 간격만 둡니다. 30° 음영 간격을 확보하지 않은 배치입니다.'}};
}

// Different math libraries can round atan2 to adjacent binary64 values.
function adjacentAngle(angle,step){
 if((step!==1&&step!==-1)||!angle||!Number.isFinite(angle))return angle;
 const a=new Float64Array([angle]);
 new BigUint64Array(a.buffer)[0]+=BigInt(step*Math.sign(angle));
 return a[0];
}
