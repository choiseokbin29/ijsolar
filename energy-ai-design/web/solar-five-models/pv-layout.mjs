import {contains} from './grid.mjs';
export function bounds(polygons){const p=polygons.flat(2);return {left:Math.min(...p.map(p=>p[0])),right:Math.max(...p.map(p=>p[0])),bottom:Math.min(...p.map(p=>p[1])),top:Math.max(...p.map(p=>p[1]))};}
function dist(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
function cross(a,b,p){return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);}
function intersects(a,b,c,d){return cross(a,b,c)*cross(a,b,d)<-1e-12&&cross(c,d,a)*cross(c,d,b)<-1e-12;}
export function fits(polygon,r,setback=0){
 const [x,y,w,h]=r,c=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
 if(!c.every(p=>contains(polygon,...p)))return false;
 for(const ring of polygon)for(let i=1;i<ring.length;i++){
  const a=ring[i-1],b=ring[i];
  if(a[0]>x+1e-7&&a[0]<x+w-1e-7&&a[1]>y+1e-7&&a[1]<y+h-1e-7)return false;
  for(let j=0;j<4;j++){const u=c[j],v=c[(j+1)%4];if(intersects(a,b,u,v))return false;
   if(setback>0&&Math.min(dist(a,u,v),dist(b,u,v),dist(u,a,b),dist(v,a,b))<setback-1e-7)return false;
  }
 }
 return true;
}
export function makeSolarLayout(polygons,{mode='ground',width=1.303,length=2.384,watts=730,tilt=15,gap=.8,setback=.6,buildingWidth=12,buildingLength=8}={}){
 if(![width,length,watts,tilt,gap,setback,buildingWidth,buildingLength].every(Number.isFinite)||width<.1||length<.1||watts<=0||tilt<0||tilt>60||gap<0||setback<0||buildingWidth<1||buildingLength<1)throw Error('설계 조건을 확인하세요.');
 const result={panels:[],buildings:[],mode,watts,tilt,gap,setback,limited:false};if(mode==='off')return result;
 const ph=length*Math.cos(tilt*Math.PI/180),pitchX=width+.02,pitchY=ph+gap;let attempts=0;
 for(const [parcel,poly] of polygons.entries()){
  const box=bounds([poly]);let region=poly;
  if(mode==='roof'){
   let found;
   for(let y=box.top-buildingLength-setback;y>=box.bottom+setback&&!found;y-=.5){for(let x=box.left+setback;x<=box.right-buildingWidth-setback;x+=.5){if(++attempts>100000){result.limited=true;break;}const r=[x,y,buildingWidth,buildingLength];if(fits(poly,r,setback)){found=r;break;}}if(result.limited)break;}
   if(!found)continue;
   const [x,y,w,h]=found;result.buildings.push({x,y,w,h,parcel});region=[[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]]];
  }
  const b=bounds([region]);let best=[];
  for(const offset of [0,.5]){
   const panels=[];
   for(let y=b.bottom+setback+offset*pitchY;y+ph<=b.top-setback+1e-7;y+=pitchY){
    for(let x=b.left+setback+offset*pitchX;x+width<=b.right-setback+1e-7;x+=pitchX){
     if(++attempts>100000||panels.length>=3000){result.limited=true;break;}
     if(fits(region,[x,y,width,ph],setback))panels.push({x,y,w:width,h:ph,parcel});
    }if(result.limited)break;
   }
   if(panels.length>best.length)best=panels;if(result.limited)break;
  }
  result.panels.push(...best);if(result.limited)break;
 }
 result.kw=result.panels.length*watts/1000;return result;
}

