import {connectionPreviewParts} from './connection-preview.mjs';
import {memberSolids} from './member-solids.mjs';
// Render the same complete model off-screen; never insert hundreds of thousands
// of bolt polygons into the live DOM just to capture five report views.
export async function structureReportViews(r,onProgress=()=>{}){
 const s=r.structure,vertices=[...(s.roofPolygons||[s.roof]).flat(),...s.posts.flatMap(p=>[p.a,p.b]),...r.panels.flatMap(p=>p.points3)];
 if(!vertices.length)throw Error('구조물 좌표가 없습니다.');
 const center=[0,1,2].map(k=>(Math.min(...vertices.map(p=>p[k]))+Math.max(...vertices.map(p=>p[k])))/2);
 const parts=s.cfg.showConnections!==false?connectionPreviewParts(r):[],solids=s.cfg.solidMembers?memberSolids(r).parts:[],views={},images=[];
 for(const view of ['plan','iso','front','side','rear']){
  onProgress('전체 구조물 '+view+' 이미지 생성 중…');
  const projection=p=>{const [x,y,z]=p.map((v,i)=>v-center[i]);if(view==='plan')return [x,-y,z];if(view==='front')return [x,-z,y];if(view==='rear')return [-x,-z,-y];if(view==='side')return [y,-z,x];const yaw=-.65,elev=.65,u=x*Math.cos(yaw)-y*Math.sin(yaw),v=x*Math.sin(yaw)+y*Math.cos(yaw);return [u,v*Math.sin(elev)-z*Math.cos(elev),v*Math.cos(elev)+z*Math.sin(elev)];};
  const projected=vertices.map(projection),sx=Math.max(...projected.map(p=>p[0]))-Math.min(...projected.map(p=>p[0])),sy=Math.max(...projected.map(p=>p[1]))-Math.min(...projected.map(p=>p[1])),scale=Math.min(1080/Math.max(1,sx),540/Math.max(1,sy)),to=p=>{const q=projection(p);return [595+q[0]*scale,340+q[1]*scale];};
  const canvas=new OffscreenCanvas(1190,680),ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1190,680);
  const poly=(points,fill,stroke,alpha=1)=>{ctx.beginPath();for(const [i,p]of points.entries()){const q=to(p);i?ctx.lineTo(...q):ctx.moveTo(...q);}ctx.closePath();ctx.globalAlpha=alpha;ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=.6;ctx.stroke();ctx.globalAlpha=1;};
  const line=(a,b,color,width=1)=>{ctx.beginPath();ctx.moveTo(...to(a));ctx.lineTo(...to(b));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
  const label=(p,text)=>{const q=to(p);ctx.font='16px sans-serif';ctx.strokeStyle='white';ctx.lineWidth=4;ctx.strokeText(text,q[0]+5,q[1]-7);ctx.fillStyle='#163d36';ctx.fillText(text,q[0]+5,q[1]-7);};
  for(const roof of s.roofPolygons||[s.roof])poly(roof,'#c4e3d4','#14634d',.6);
  for(const p of s.posts)line(p.a,p.b,'#6a7787',3);
  for(const m of s.members)line(m.a,m.b,m.kind==='base'?'#cc8137':'#108c87',m.kind==='base'?4:2);
  for(const p of [...r.panels].sort((a,b)=>projection(b.points3[0])[2]-projection(a.points3[0])[2]))poly(p.points3,'#2689ce','#17638a',r.opacity??.8);
  for(const part of solids)for(const face of part.faces)poly(face,part.kind==='bolt'?'#334454':part.kind==='plate'?'#b79256':'#8497a0','#354c56',.8);
  for(const part of parts)for(const face of part.faces)poly(face,part.kind==='plate'?'#d1af68':'#425b6c','#41575a',.95);
  for(let i=0;!r.mixed&&i<s.blocks.length-1;i++){const a=s.blocks[i],b=s.blocks[i+1],p=[a.rect[0],a.rect[1]+a.rect[3],0],q=[a.rect[0],b.rect[1],0];line(p,q,'#a23b32');label(p.map((v,k)=>(v+q[k])/2),(b.rect[1]-a.rect[1]-a.rect[3]).toFixed(3)+'m gap');}
  for(const block of s.blocks){const posts=s.posts.filter(p=>p.tier===block.index);for(const p of [posts[0],posts.at(-1)].filter(Boolean))label(p.b,(p.length??Math.hypot(...p.a.map((v,i)=>v-p.b[i]))).toFixed(3)+'m');}
  for(const [kind,id]of [['post','P1'],['base','B1'],['rail','C1']]){const m=kind==='post'?s.posts[0]:s.members.find(m=>m.kind===kind);if(m)label(m.b,id+' '+m.section);}
  ctx.font='20px sans-serif';ctx.fillStyle='#244e4b';ctx.fillText(view+' · '+r.panels.length+' panels · REV '+(r.designRevision??''),20,30);
  const blob=await canvas.convertToBlob({type:'image/png'}),bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
  views[view]=`<img src="data:image/png;base64,${btoa(binary)}" alt="${view} 전체 구조물·접합부">`;images.push({name:'structure-'+view+'.png',blob});
 }
 return {views,images};
}
