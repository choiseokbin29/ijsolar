// Compare image rectangles with the selected building, never with parcel bounds.
// These are screening heuristics, not surveyed eaves or confidence probabilities.
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function signedArea(r){if(!r?.length)return 0;const [x,y]=r[0];return r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+(p[0]-x)*(q[1]-y)-(q[0]-x)*(p[1]-y)},0)/2;}
function intersection(subject,clip){let out=subject;const direction=Math.sign(signedArea(clip));for(let i=0;i<clip.length&&out.length;i++){const a=clip[i],b=clip[(i+1)%clip.length],input=out;out=[];let p=input.at(-1),dp=cross(a,b,p)*direction;for(const q of input){const dq=cross(a,b,q)*direction;if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}if(dq>=0)out.push(q);p=q;dp=dq;}}return Math.abs(signedArea(out));}
const valid=r=>Array.isArray(r)&&r.length>=3&&r.every(p=>p?.length===2&&p.every(Number.isFinite));
export function matchRoofCandidates(candidates,reference,{maxCandidates=18}={}){
 if(!valid(reference))return [];
 const referenceArea=Math.abs(signedArea(reference));if(referenceArea<1e-8)return [];
 const matches=[];
 for(const c of candidates){if(!valid(c.points)||c.points.length!==4)continue;const area=Math.abs(signedArea(c.points));if(area<1e-8)continue;
 const overlap=intersection(reference,c.points),coverage=Math.min(1,overlap/referenceArea),precision=Math.min(1,overlap/area),ratio=area/referenceArea;
 // Reject tiny roof fragments, long boundary strips, neighbours and joined roofs.
 const axes=[0,1].map(i=>{const a=c.points[i],b=c.points[i+1],length=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/length,(b[1]-a[1])/length]});
 const spans=axes.map(axis=>{const span=r=>{const values=r.map(p=>(p[0]-reference[0][0])*axis[0]+(p[1]-reference[0][1])*axis[1]);return Math.max(...values)-Math.min(...values)};return span(c.points)/span(reference)});
 if(coverage<.45||precision<.55||ratio>2.2||spans.some(s=>!Number.isFinite(s)||s<.4))continue;
 const matchScore=coverage*.55+precision*.3+Math.min(ratio,1/ratio)*.1+Math.min(1,Math.max(0,Number(c.score)||0))*.05;
 matches.push({...c,buildingMatch:{coverage,precision,areaRatio:ratio,partial:coverage<.75},matchScore});
 }
 return matches.sort((a,b)=>b.matchScore-a.matchScore||b.pixels-a.pixels).slice(0,maxCandidates);
}
