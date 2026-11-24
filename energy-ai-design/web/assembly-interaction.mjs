export function closestSnap(points,target,radius){let best=null,distance=radius;for(const p of points){const d=Math.hypot(p.screen[0]-target[0],p.screen[1]-target[1]);if(d<distance){best=p;distance=d;}}return best;}
export function connectionKey(a,b){return a===b?null:[a,b].sort().join('|');}
export function connectionLength(a,b){return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);}
