// Streaming bounds: spreading large point arrays into Math.min/max exceeds the JS argument limit.
export function previewProjection(skp,yaw=-.6,elev=.6){const cy=Math.cos(yaw),sy=Math.sin(yaw),ce=Math.cos(elev),se=Math.sin(elev);return p=>skp?[p[0]*cy-p[1]*sy,(p[0]*sy+p[1]*cy)*se-p[2]*ce]:[p[0],-p[1]];}
export function previewViewport(model,project,zoom=1){
 const min=[Infinity,Infinity],max=[-Infinity,-Infinity];let count=0;
 const visit=p=>{if(!Array.isArray(p)||p.length<2||!p.every(Number.isFinite))throw Error('파일 좌표가 올바르지 않습니다.');const q=project(p);for(let k=0;k<2;k++){if(!Number.isFinite(q[k]))throw Error('파일 투영 좌표를 확인하세요.');min[k]=Math.min(min[k],q[k]);max[k]=Math.max(max[k],q[k]);}count++;};
 for(const line of model.lines){visit(line.a);visit(line.b);}for(const text of model.texts||[])visit(text.point);
 if(!count)throw Error('표시할 파일 도형이 없습니다.');
 const scale=Math.min(900/Math.max(1,max[0]-min[0]),500/Math.max(1,max[1]-min[1]))*zoom;
 return {min,max,pointCount:count,to:p=>{const q=project(p);return [500+(q[0]-(min[0]+max[0])/2)*scale,300+(q[1]-(min[1]+max[1])/2)*scale];}};
}
