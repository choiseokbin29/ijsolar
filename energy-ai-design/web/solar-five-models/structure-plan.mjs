import {fits} from './pv-layout.mjs';
const rad=d=>d*Math.PI/180;
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1];
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
export function hull(points){const p=points.map(p=>p.slice()).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;const build=a=>{const r=[];for(const q of a){while(r.length>1&&cross(r.at(-2),r.at(-1),q)<=1e-9)r.pop();r.push(q)}return r};return [...build(p).slice(0,-1),...build(p.reverse()).slice(0,-1)];}
export function polygonsOverlap(a,b){for(const r of [a,b])for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],axis=[q[1]-p[1],p[0]-q[0]],aa=a.map(v=>dot(v,axis)),bb=b.map(v=>dot(v,axis));if(Math.max(...aa)<=Math.min(...bb)+1e-7||Math.max(...bb)<=Math.min(...aa)+1e-7)return false}return true;}
// Feasible lower-left origins of a whole packed rectangle, inset from each
// actual edge. This handles slightly skewed API quadrilaterals without
// retreating every tier or rejecting an otherwise usable building.
function frontAnchor(poly,width,depth,setback,all=false){
 const area=poly.reduce((n,p,i)=>{const q=poly[(i+1)%poly.length];return n+p[0]*q[1]-p[1]*q[0]},0),sign=Math.sign(area),xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),left=Math.min(...xs)+setback,right=Math.max(...xs)-setback-width,bottom=Math.min(...ys)+setback,top=Math.max(...ys)-setback-depth;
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
function finite(name,value,min,max){const n=Number(value);if(!Number.isFinite(n)||n<min||n>max)throw Error(`${name}: ${min}~${max} 범위로 입력하세요.`);return n;}
export const defaultStructure={enabled:true,reserveShadow:false,tiers:2,axis:'depth',reverse:false,panelTilt:15,roofTilt:0,frontHeight:.5,postSpacing:2.8,baseSpacing:3,railSpacing:1.2,minAisle:.1,opacity:.28,mode:'new',baseDepth:.075,railDepth:.075,baseSection:'C-100 × 50 × 20 × 2.3T',railSection:'C-75 × 45 × 15 × 2.3T',postSection:'각관 100 × 100 × 3.2T'};
export function structurePlan(roof,options,settings={}){
 const cfg={...defaultStructure,...settings},tiers=Number(cfg.tiers);if(!Number.isSafeInteger(tiers)||tiers<1)throw Error('단 수는 정수로 입력하세요.');
 const angle=finite('패널 경사',cfg.panelTilt,0,60),roofTilt=finite('지붕 경사',cfg.roofTilt,-45,45),front=finite('앞기둥/기존 베이스 높이',cfg.frontHeight,0,10),postSpacing=finite('기둥 가로 간격',cfg.postSpacing,.3,8),baseSpacing=finite('베이스 지지 간격',cfg.baseSpacing,.3,8),railSpacing=finite('C형강 간격',cfg.railSpacing,.2,4),aisle=finite('최소 단 간격',cfg.minAisle,0,5),width=finite('패널 폭',options.width,.1,4),length=finite('패널 길이',options.length,.1,5),gap=finite('패널 간격',options.gap,0,1),setback=finite('가장자리 이격',options.setback,0,5),baseDepth=finite('베이스 높이',cfg.baseDepth,.01,.5),railDepth=finite('C형강 높이',cfg.railDepth,.01,.5),watts=finite('패널 출력',options.watts,1,2000);
 if(!['new','reuse','direct'].includes(cfg.mode))throw Error('구조물 방식을 확인하세요.');
 const origin=roof.points[0],end=roof.points[1],t=Math.atan2(end[1]-origin[1],end[0]-origin[0]),ex=[Math.cos(t),Math.sin(t)],ey=[-ex[1],ex[0]],r=roof.points.map(p=>[dot([p[0]-origin[0],p[1]-origin[1]],ex),dot([p[0]-origin[0],p[1]-origin[1]],ey)]),ys=r.map(p=>p[1]);
 const roofSign=(Math.max(...ys)+Math.min(...ys))>=0?1:-1,roofGradient=roofSign*Math.tan(rad(roofTilt));
 // v is the front-to-rear ramp direction. The building's first edge defines width.
 let u=cfg.axis==='width'?[0,1]:[1,0],v=cfg.axis==='width'?[1,0]:[0,1];if(cfg.panelAzimuth!==undefined){const az=finite('패널 방위각',cfg.panelAzimuth,0,360)*Math.PI/180;const worldV=[-Math.sin(az),-Math.cos(az)],worldU=[-Math.cos(az),Math.sin(az)];u=[dot(worldU,ex),dot(worldU,ey)];v=[dot(worldV,ex),dot(worldV,ey)];}if(cfg.reverse)v=v.map(x=>-x);
 const to=xy=>[dot(xy,u),dot(xy,v)],back=([x,y])=>[x*u[0]+y*v[0],x*u[1]+y*v[1]],local=r.map(to),xs=local.map(p=>p[0]),vs=local.map(p=>p[1]),loU=Math.min(...xs)+setback,hiU=Math.max(...xs)-setback,loV=Math.min(...vs)+setback,hiV=Math.max(...vs)-setback,span=hiV-loV;
 const northBuilding=[ex[1],ey[1]],north=[dot(northBuilding,u),dot(northBuilding,v)],baseZ=([x,y])=>roofGradient*back([x,y])[1],world=([x,y])=>{const b=back([x,y]);return [origin[0]+b[0]*ex[0]+b[1]*ey[0],origin[1]+b[0]*ex[1]+b[1]*ey[1]]};
 const roofAlongV=roofGradient*v[1],roofAlongU=roofGradient*u[1],tangent=Math.tan(rad(angle));
 if(cfg.mode==='direct'&&(Math.abs(tangent-roofAlongV)>.001))throw Error('C형강 직접 설치는 패널 각도를 선택 방향의 지붕 경사와 맞춰야 합니다. 각도를 조정하거나 기존 베이스 활용을 선택하세요.');
 const den=Math.tan(rad(30))+roofGradient*northBuilding[1];if(den<=.05)throw Error('입력 지붕 경사에서 30° 남중 그림자 투영을 계산할 수 없습니다. 지붕 경사와 방향을 확인하세요.');
 const ph=length*Math.cos(rad(angle)),pitch=ph+gap,initialCols=Math.floor((hiU-loU+gap)/(width+gap)),maxRows=Math.floor((span/tiers+gap)/pitch),maxTotalRows=Math.floor((span+gap)/pitch);
 let cols=initialCols;
 if(cols<1||maxRows<1)throw Error('지정한 단 수와 이격거리 안에 패널 한 열이 들어가지 않습니다. 단 수 또는 조건을 조정하세요.');

 const ring=[...local,local[0]];let chosen;
 const make=(rowCounts,packed=false)=>{const step=span/tiers,totalWidth=cols*width+(cols-1)*gap,packedRows=Array.isArray(rowCounts)?rowCounts.reduce((a,b)=>a+b,0):rowCounts*tiers,anchor=packed?frontAnchor(local,totalWidth,packedRows*ph+(packedRows-1)*gap,setback):frontAnchor(local,totalWidth,(tiers-1)*step+rowCounts*ph+(rowCounts-1)*gap,setback);if(!anchor)return null;const startU=anchor[0],blocks=[];let nextV=packed?anchor[1]:loV;for(let i=0;i<tiers;i++){
   const rows=Array.isArray(rowCounts)?rowCounts[i]:rowCounts,depth=rows*ph+(rows-1)*gap,startV=packed?nextV:anchor[1]+i*step;nextV=startV+depth+gap;const rect=[startU,startV,totalWidth,depth];if(!fits([ring],rect,0))return null;
   // Setback checked against the original polygon, not only its bounding box.
   if(!fits([ [...r.map(to),to(r[0])] ],rect,setback))return null;
   if(front+depth*(tangent-roofAlongV)<-.000001)return null;
   const stack=cfg.mode==='direct'?railDepth:baseDepth+railDepth,frontZ=cfg.mode==='direct'?0:front;
   const z=(x,y)=>baseZ([x,startV])+frontZ+stack+(y-startV)*tangent;
   const corners=[[startU,startV],[startU+totalWidth,startV],[startU+totalWidth,startV+depth],[startU,startV+depth]],points3=corners.map(([x,y])=>[x,y,z(x,y)]);
   const shadow=hull([...corners,...points3.map(([x,y,z])=>{const d=Math.max(0,(z-baseZ([x,y]))/den);return [x+north[0]*d,y+north[1]*d]})]);
   const block={index:i,rows,cols,rect,corners,points3,shadow,z,frontPost:front,rearPost:front+depth*(tangent-roofAlongV),panels:[]};
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){const x=startU+col*(width+gap),y=startV+row*pitch,points=[[x,y],[x+width,y],[x+width,y+ph],[x,y+ph]];block.panels.push({points:points.map(world),points3:points.map(([x,y])=>[x,y,z(x,y)]),tier:i,roof:0,face:i});}
   blocks.push(block);
 }
 for(let i=0;i<blocks.length;i++)for(let j=0;j<blocks.length;j++)if(i!==j){if(cfg.reserveShadow&&polygonsOverlap(blocks[i].shadow,blocks[j].corners))return null;const a=blocks[i].rect,b=blocks[j].rect;if(cfg.reserveShadow&&i<j&&b[1]-(a[1]+a[3])<aisle-1e-7)return null;}
 return blocks;};
 // Maximise whole portrait rows while reserving roof-plane shadow clearance.
 for(cols=initialCols;cols>=1&&!chosen;cols--){
 if(cfg.reserveShadow){for(let rows=maxRows;rows>=1;rows--){const blocks=make(rows);if(blocks){chosen=blocks;break}}}else{for(let total=maxTotalRows;total>=tiers;total--){const rows=Array.from({length:tiers},(_,i)=>Math.floor(total/tiers)+(i<total%tiers?1:0)),blocks=make(rows,true);if(blocks){chosen=blocks;break}}}
 }
 if(!chosen)throw Error(cfg.reserveShadow?'30° 남중 그림자·기둥 길이·경계를 만족하는 배치가 없습니다. 단 수, 앞기둥 높이 또는 각도를 낮추세요.':'외곽 이격·기둥 길이·경계를 만족하는 배치가 없습니다. 단 수 또는 각도를 조정하세요.');
 const members=[],posts=[],panels=chosen.flatMap(b=>b.panels),stations=(start,len,pitch)=>{const count=Math.max(1,Math.ceil(len/pitch));return Array.from({length:count+1},(_,i)=>start+len*i/count)};
 for(const b of chosen){const [x,y,w,d]=b.rect,us=stations(x,w,postSpacing),vs=stations(y,d,baseSpacing),cs=stations(y,d,railSpacing);
 if(cfg.mode==='new')for(const u of us)for(const v of vs){const foot=baseZ([u,v]),top=b.z(u,v)-baseDepth-railDepth;posts.push({tier:b.index,length:top-foot,a:[u,v,foot],b:[u,v,top],section:cfg.postSection});}
 if(cfg.mode!=='direct')for(const u of us)members.push({kind:'base',tier:b.index,a:[u,y,b.z(u,y)-railDepth-baseDepth/2],b:[u,y+d,b.z(u,y+d)-railDepth-baseDepth/2],section:cfg.baseSection});
 for(const v of cs)members.push({kind:'rail',tier:b.index,a:[x,v,b.z(x,v)-railDepth/2],b:[x+w,v,b.z(x+w,v)-railDepth/2],section:cfg.railSection});
 }
 const panelArea=panels.length*width*length,footArea=chosen.reduce((s,b)=>s+b.rect[2]*b.rect[3],0);
 return {panels,kw:panels.length*watts/1000,watts,mode:'roof',buildings:[],regions:chosen.map(b=>b.corners.map(world)),ridges:[],insets:[],opacity:Math.max(.08,Math.min(.6,Number(cfg.opacity)||.28)),faceSummary:chosen.map(b=>({name:`${b.index+1}단`,tilt:angle,count:b.panels.length,kw:b.panels.length*watts/1000})),measurements:[],structure:{cfg:{...cfg,panelTilt:angle},blocks:chosen.map(({z,...b})=>({...b,shadowWorld:b.shadow.map(world)})),posts,members,roof:local.map(([x,y])=>[x,y,baseZ([x,y])]),inset:(frontAnchor(local,0,0,setback,true)||[]).map(([x,y])=>[x,y,baseZ([x,y])]),setback,sunAltitude:30,north,postCount:posts.length,panelArea,footArea,totalBaseLength:members.filter(m=>m.kind==='base').reduce((s,m)=>s+Math.hypot(...m.a.map((v,i)=>v-m.b[i])),0),totalRailLength:members.filter(m=>m.kind==='rail').reduce((s,m)=>s+Math.hypot(...m.a.map((v,i)=>v-m.b[i])),0),warning:cfg.reserveShadow?'30° 남중·정남 태양, 도면 북쪽 기준. 그림자를 지붕면에 투영해 간격을 확보한 보수적 배치입니다. 오전·오후 음영, 주변 장애물, 구조 안전은 별도 검토합니다.':'최대 채움: 외곽 이격은 한 번만 적용하고 앞쪽부터 배치합니다. 단 사이는 패널 간격만 적용합니다. 보라색 30° 그림자는 참고 표시이며 단 사이 음영 간격은 확보하지 않은 배치입니다.'}};
}

