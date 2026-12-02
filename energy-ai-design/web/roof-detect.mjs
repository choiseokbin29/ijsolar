import {matchRoofCandidates} from './roof-candidate-match.mjs';
// Browser-local image analysis: colour regions -> morphology -> oriented roof rectangles.
// Proposals require visual confirmation; imagery is never treated as surveyed geometry.
export function detectRoofCandidates({data,width,height}, {mask=null,minArea=80,maxCandidates=18,targetRing=null}={}) {
 const n=width*height,classes=new Uint8Array(n);
 for(let i=0;i<n;i++){if(mask&&!mask[i])continue;const r=data[i*4],g=data[i*4+1],b=data[i*4+2],max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min,bright=(r+g+b)/3;
 if(bright<28)continue;
 // Crop/grass greens are not roof proposals. Separate common sheet-metal roof colours.
 if(g>r*1.10&&g>b*1.13)continue;
 if(b>r*1.14&&b>g*1.04)classes[i]=1;
 else if(r>g*1.13&&r>b*1.12)classes[i]=2;
 else if(delta<34&&bright>155)classes[i]=3;
 else if(b>r*1.03&&g>r*1.02&&bright>55)classes[i]=4;
 else if(delta<24&&bright>65)classes[i]=5;
 }
 const candidates=[];
 for(let cls=1;cls<=5;cls++){
 const raw=new Uint8Array(n);for(let i=0;i<n;i++)raw[i]=classes[i]===cls?1:0;
 // Close small breaks caused by ribs, panel seams and compression artefacts.
 const dil=new Uint8Array(n),closed=new Uint8Array(n);
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){const i=y*width+x;if(raw[i])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)dil[i+dy*width+dx]=1;}
 for(let y=2;y<height-2;y++)for(let x=2;x<width-2;x++){const i=y*width+x;let on=1;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(!dil[i+dy*width+dx])on=0;closed[i]=on&&(!mask||mask[i])?1:0;}
 const seen=new Uint8Array(n),queue=new Int32Array(n);
 for(let start=0;start<n;start++){if(!closed[start]||seen[start])continue;let head=0,tail=1;queue[0]=start;seen[start]=1;const boundary=[];let sx=0,sy=0;
 while(head<tail){const i=queue[head++],x=i%width,y=Math.floor(i/width);sx+=x;sy+=y;let edge=false;for(const j of [i-1,i+1,i-width,i+width]){if(j<0||j>=n||Math.abs(j%width-x)>1||!closed[j]){edge=true;continue}if(!seen[j]){seen[j]=1;queue[tail++]=j}}if(edge)boundary.push([x,y]);}
 if(tail<minArea||tail>n*.7||boundary.length<12)continue;
 let best=null;for(let deg=0;deg<180;deg+=2){const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);let loX=Infinity,loY=Infinity,hiX=-Infinity,hiY=-Infinity;for(const [x,y]of boundary){const u=x*c+y*s,v=-x*s+y*c;loX=Math.min(loX,u);hiX=Math.max(hiX,u);loY=Math.min(loY,v);hiY=Math.max(hiY,v)}const w=hiX-loX+1,h=hiY-loY+1,area=w*h;if(!best||area<best.area)best={c,s,loX,loY,hiX,hiY,w,h,area};}
 // Separate parallel roofs when thin paths/shadows connect colour regions.
 if(tail>1500&&Math.min(best.w,best.h)>35){let splitBest=null;
 for(let deg=0;deg<180;deg+=2){const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),hist=new Map();for(let k=0;k<tail;k++){const i=queue[k],x=i%width,y=Math.floor(i/width),v=Math.round(-x*s+y*c);hist.set(v,(hist.get(v)||0)+1)}const lo=Math.min(...hist.keys()),hi=Math.max(...hist.keys());let peak=0;const smooth=[];for(let v=lo;v<=hi;v++){const count=((hist.get(v-1)||0)+(hist.get(v)||0)+(hist.get(v+1)||0))/3;smooth.push(count);peak=Math.max(peak,count)}if(peak<35)continue;const runs=[];let begin=null;for(let v=lo;v<=hi+1;v++){const on=v<=hi&&smooth[v-lo]>peak*.62;if(on&&begin===null)begin=v;if(!on&&begin!==null){if(v-begin>=8)runs.push([begin,v-1]);begin=null}}if(runs.length<2||runs.length>10)continue;const parts=[];let pixels=0;for(const [v0,v1]of runs){let u0=Infinity,u1=-Infinity,count=0;for(let k=0;k<tail;k++){const i=queue[k],x=i%width,y=Math.floor(i/width),v=-x*s+y*c;if(v<v0||v>v1)continue;const u=x*c+y*s;u0=Math.min(u0,u);u1=Math.max(u1,u);count++}const w=u1-u0,h=v1-v0,fill=count/((w+1)*(h+1));if(w/h<2.3||fill<.7||count<minArea)continue;pixels+=count;const points=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>[u*c-v*s,u*s+v*c]);parts.push({points,score:Math.min(.95,fill*.72+.1),fill,pixels:count,center:[(u0+u1)/2*c-(v0+v1)/2*s,(u0+u1)/2*s+(v0+v1)/2*c],colour:cls,method:'영상 색상·분리 외곽 분석'})}const merit=pixels/tail;if(parts.length>=2&&merit>.55&&(!splitBest||merit>splitBest.merit))splitBest={parts,merit};
 }if(splitBest){candidates.push(...splitBest.parts);if(!targetRing)continue}}
 const fill=tail/best.area,aspect=Math.max(best.w,best.h)/Math.min(best.w,best.h);if(fill<.57||aspect>18||Math.min(best.w,best.h)<7)continue;
 let {c,s,loX,loY,hiX,hiY}=best;const back=([u,v])=>[u*c-v*s,u*s+v*c];let points=[[loX,loY],[hiX,loY],[hiX,hiY],[loX,hiY]].map(back);if(best.h>best.w)points=[points[1],points[2],points[3],points[0]];
 const score=Math.min(.95,fill*.72+(cls<=2?.2:.1));candidates.push({points,score,fill,pixels:tail,center:[sx/tail,sy/tail],colour:cls,method:'영상 색상·외곽 분석'});
 }
 }
 if(targetRing)return matchRoofCandidates(candidates,targetRing,{maxCandidates});
 candidates.sort((a,b)=>b.score-a.score||b.pixels-a.pixels);
 const selected=[];for(const c of candidates){if(selected.some(q=>Math.hypot(c.center[0]-q.center[0],c.center[1]-q.center[1])<Math.sqrt(Math.min(c.pixels,q.pixels))*.6))continue;selected.push(c);if(selected.length>=maxCandidates)break}return selected;
}
