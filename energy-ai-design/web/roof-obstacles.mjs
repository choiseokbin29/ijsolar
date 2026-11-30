// Image contrast proposals only; no semantic identification or obstacle height inferred.
export function detectObstacleCandidates({data,width:w,height:h},{mask,metresPerPixel=.1}={}){
 if(!mask||mask.length!==w*h||!(metresPerPixel>0))throw Error('선택 지붕 영상 범위를 확인하세요.');
 // Analyse at approximately 0.20m sample spacing, never claim improved native resolution.
 const step=Math.max(1,Math.round(.2/metresPerPixel)), W=Math.floor(w/step),H=Math.floor(h/step),n=W*H,scale=step*metresPerPixel;
 const rgb=new Float32Array(n*3),valid=new Uint8Array(n),stride=W+1,counts=new Float64Array((W+1)*(H+1)),sums=[0,1,2].map(()=>new Float64Array(counts.length));
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let i=y*W+x,k=(y*step+Math.floor(step/2))*w+x*step+Math.floor(step/2);if(mask[k]){valid[i]=1;for(let c=0;c<3;c++)rgb[3*i+c]=data[4*k+c];}const j=(y+1)*stride+x+1;counts[j]=counts[j-1]+counts[j-stride]-counts[j-stride-1]+valid[i];for(let c=0;c<3;c++)sums[c][j]=sums[c][j-1]+sums[c][j-stride]-sums[c][j-stride-1]+rgb[i*3+c];}
 const sum=(a,x0,y0,x1,y1)=>a[y1*stride+x1]-a[y0*stride+x1]-a[y1*stride+x0]+a[y0*stride+x0];
 const radius=Math.max(3,Math.round(1.5/scale)),edge=Math.max(1,Math.ceil(.4/scale)),raw=new Uint8Array(n);
 for(let y=radius;y<H-radius;y++)for(let x=radius;x<W-radius;x++){let i=y*W+x;if(!valid[i]||sum(counts,x-edge,y-edge,x+edge+1,y+edge+1)!==(edge*2+1)**2)continue;const a=x-radius,b=y-radius,c=x+radius+1,d=y+radius+1,count=sum(counts,a,b,c,d);if(count<(2*radius+1)**2*.85)continue;const delta=Math.sqrt(sums.reduce((t,v,j)=>t+(rgb[i*3+j]-sum(v,a,b,c,d)/count)**2,0)/3);if(delta>=32)raw[i]=1;}
 const seen=new Uint8Array(n),queue=new Int32Array(n),out=[];
 for(let i=0;i<n;i++){if(!raw[i]||seen[i])continue;let head=0,tail=1,x0=W,y0=H,x1=0,y1=0;queue[0]=i;seen[i]=1;while(head<tail){let q=queue[head++],x=q%W,y=Math.floor(q/W);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let X=x+dx,Y=y+dy,j=Y*W+X;if(X>=0&&X<W&&Y>=0&&Y<H&&raw[j]&&!seen[j]){seen[j]=1;queue[tail++]=j;}}}
 const A=(x1-x0+1)*scale,B=(y1-y0+1)*scale,area=A*B,fill=tail/((x1-x0+1)*(y1-y0+1));if(tail<3||Math.min(A,B)<.4||area<.25||area>60||fill<.22||Math.max(A,B)>15)continue;
 out.push({points:[[x0*step,y0*step],[(x1+1)*step,y0*step],[(x1+1)*step,(y1+1)*step],[x0*step,(y1+1)*step]],area,kind:'영상 대비 후보',shape:Math.max(A,B)/Math.min(A,B)>3?'길쭉한 영역':'돌출부·설비 가능 영역'});
 }
 return out.sort((a,b)=>b.area-a.area).slice(0,24);
}
export function ridgeExclusion(roof,width){
 if(roof?.type!=='gable'||roof.ridge?.length!==2||!(width>0))return [];
 const [a,b]=roof.ridge,dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<.1)return [];
 const x=-dy/l*width/2,y=dx/l*width/2;return [[a[0]+x,a[1]+y],[b[0]+x,b[1]+y],[b[0]-x,b[1]-y],[a[0]-x,a[1]-y]];
}
export function confirmedRoofHoles(roof){
 const ridge=ridgeExclusion(roof,Number(roof.ridgeClearance||0));
 return [...(roof.holes||[]),...(roof.obstacles||[]).filter(o=>o.confirmed).map(o=>o.points),...(ridge.length?[ridge]:[])];
}
