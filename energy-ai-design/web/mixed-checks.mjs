import {polygonsOverlap,hull} from './structure-plan.mjs';
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function segmentTriangle(a,b,t){const d=sub(b,a),e1=sub(t[1],t[0]),e2=sub(t[2],t[0]),h=cross(d,e2),det=dot(e1,h);if(Math.abs(det)<1e-10)return false;const inv=1/det,s=sub(a,t[0]),u=inv*dot(s,h);if(u<0||u>1)return false;const q=cross(s,e1),v=inv*dot(d,q),w=inv*dot(e2,q);return v>=0&&u+v<=1&&w>=0&&w<=1;}
function triangles(p){return [[p[0],p[1],p[2]],[p[0],p[2],p[3]]]}
function intersects(a,b){for(const x of triangles(a))for(const y of triangles(b)){for(let i=0;i<3;i++)if(segmentTriangle(x[i],x[(i+1)%3],y)||segmentTriangle(y[i],y[(i+1)%3],x))return true;const n=cross(sub(x[1],x[0]),sub(x[2],x[0])),len=Math.hypot(...n);if(len>0&&y.every(p=>Math.abs(dot(n,sub(p,x[0])))/len<.001)){const axis=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))),project=p=>p.filter((_,i)=>i!==axis);if(polygonsOverlap(x.map(project),y.map(project)))return true;}}return false;}
function world(r,p){const f=r.structure.frame,x=p[0]*f.u[0]+p[1]*f.v[0],y=p[0]*f.u[1]+p[1]*f.v[1];return [f.origin[0]+x*f.ex[0]+y*f.ey[0],f.origin[1]+x*f.ex[1]+y*f.ey[1],p[2]+Number(r.structure.cfg.elevation||0)]}
export function checkMixed(results,sun={altitude:30,azimuth:180}){const issues=[];for(let i=0;i<results.length;i++)for(let j=i+1;j<results.length;j++){
 const a=results[i].panels.map(p=>p.points3.map(q=>world(results[i],q))),b=results[j].panels.map(p=>p.points3.map(q=>world(results[j],q)));
 for(const [ai,pa]of a.entries())for(const [bi,pb]of b.entries()){
 if(intersects(pa,pb))issues.push({type:'panel-intersection',zones:[i+1,j+1],panels:[ai+1,bi+1]});
 const shade=(source,target,from,to)=>{const u=sub(target[1],target[0]),v=sub(target[2],target[0]),n=cross(u,v),ray=[-Math.sin(sun.azimuth*Math.PI/180),-Math.cos(sun.azimuth*Math.PI/180),-Math.tan(sun.altitude*Math.PI/180)],den=dot(n,ray);if(Math.abs(den)<1e-10)return;const hit=source.map(p=>{const t=dot(n,sub(target[0],p))/den;return t>=0?p.map((x,k)=>x+t*ray[k]):null});if(hit.some(p=>!p))return;const axis=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))),proj=p=>p.filter((_,k)=>k!==axis);if(polygonsOverlap(hull(hit.map(proj)),target.map(proj)))issues.push({type:'shadow-projection',from,to,panels:[ai+1,bi+1]})};
 shade(pa,pb,i+1,j+1);shade(pb,pa,j+1,i+1);
 }
 }return {issues,method:'panel triangles at shared elevation; 30-degree south solar rays on target panel planes',scope:'panel surfaces only; member solids, other sun times and partial-plane shadows excluded'};}
