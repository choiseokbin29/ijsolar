import {distance,facetLayout} from './roof-precision.mjs';
import {simpleRing} from './site-layout.mjs';
export function apiBuildingRoof(feature,tilt=20){
 let points=feature.geometry.coordinates[0].map(p=>p.slice());
 if(distance(points[0],points.at(-1))<.01)points.pop();
 if(!simpleRing(points))throw Error('건물 좌표의 외곽을 확인하세요.');
 let start=0;for(let i=1;i<points.length;i++)if(distance(points[i],points[(i+1)%points.length])>distance(points[start],points[(start+1)%points.length]))start=i;
 points=[...points.slice(start),...points.slice(0,start)];
 return {points,originalPoints:points.map(p=>p.slice()),type:'flat',ridge:[],tiltA:tilt,tiltB:tilt,source:'api',confirmed:true};
}
export function apiBuildingDimensions(roof){
 const [a,b]=roof.points,dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),ux=dx/length,uy=dy/length;
 const xs=roof.points.map(p=>(p[0]-a[0])*ux+(p[1]-a[1])*uy),ys=roof.points.map(p=>-(p[0]-a[0])*uy+(p[1]-a[1])*ux);
 const width=Math.max(...xs)-Math.min(...xs),depth=Math.max(...ys)-Math.min(...ys);
 return {width,depth,slopeDepth:depth/Math.cos(roof.tiltA*Math.PI/180)};
}
