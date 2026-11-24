import {simpleRing} from './site-layout.mjs';
// Align opposite edges around their existing centre, preserving winding and order.
export function symmetricRectangle(points){
 if(points?.length!==4||!points.every(p=>p?.length>=2&&p.slice(0,2).every(Number.isFinite))||!simpleRing(points))throw Error('대칭 맞추기는 둘레 순서로 지정한 모서리 4점에서 사용하세요.');
 const center=[0,1].map(k=>points.reduce((s,p)=>s+p[k],0)/4),p=points.map(q=>q.map((v,k)=>v-center[k]));
 const cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>a.map((v,k)=>v-b[k]),turns=p.map((q,i)=>cross(sub(p[(i+1)%4],q),sub(p[(i+2)%4],p[(i+1)%4])));
 if(turns.some(t=>Math.abs(t)<1e-8||Math.sign(t)!==Math.sign(turns[0])))throw Error('오목하거나 겹친 외곽은 대칭으로 맞출 수 없습니다. 4점을 다시 지정하세요.');
 const dx=p[1][0]-p[0][0]+p[2][0]-p[3][0],dy=p[1][1]-p[0][1]+p[2][1]-p[3][1],len=Math.hypot(dx,dy);if(len<.01)throw Error('기준 변의 길이가 너무 짧습니다.');
 const u=[dx/len,dy/len],v=[-u[1],u[0]],dot=(q,a)=>q[0]*a[0]+q[1]*a[1],width=(dot(p[1],u)+dot(p[2],u)-dot(p[0],u)-dot(p[3],u))/2,height=(dot(p[2],v)+dot(p[3],v)-dot(p[0],v)-dot(p[1],v))/2;
 if(width<.1||Math.abs(height)<.1)throw Error('영역이 너무 작습니다.');
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>center.map((c,k)=>c+x*width/2*u[k]+y*height/2*v[k]));
}
