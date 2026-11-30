import {jobCheckpoint} from './background-job.mjs';
import {encodePdf} from './report-pdf.mjs';
export async function proposalArtifacts(html,onProgress=()=>{},signal){
 const doc=new DOMParser().parseFromString(html,'text/html'),sheets=[...doc.querySelectorAll('.sheet')],pages=[];
 if(document.fonts?.ready)await document.fonts.ready;
 for(const [index,sheet] of sheets.entries()){
  await jobCheckpoint(signal);
  onProgress(`출력 이미지 ${index+1} / ${sheets.length} 생성 중…`);
  const canvas=document.createElement('canvas');canvas.width=1190;canvas.height=6000;const c=canvas.getContext('2d');c.fillStyle='white';c.fillRect(0,0,1190,6000);let y=55;
  const wrap=(str,size,width)=>{c.font=`400 ${size}px sans-serif`;const lines=[];let line='';for(const ch of String(str)){if(ch==='\n'||(line&&c.measureText(line+ch).width>width)){lines.push(line);line='';if(ch==='\n')continue;}line+=ch;}if(line)lines.push(line);return lines.length?lines:[''];};
  const text=(str,size=21,bold=false)=>{const lines=wrap(str,size,1080);c.font=`${bold?'700':'400'} ${size}px sans-serif`;c.fillStyle='#173d36';for(const line of lines){c.fillText(line,55,y+size);y+=size*1.4;}y+=10;};
  for(const el of sheet.children){
   if(el.tagName==='HEADER'){text(el.querySelector('.eyebrow')?.textContent||'자이온솔라',18);text(el.querySelector('h1')?.textContent||'',32,true);for(const e of el.querySelectorAll('p,.byline'))text(e.textContent,17);y+=12;}
   else if(el.tagName==='IMG'||el.localName==='svg'){
    let url,revoke=false;if(el.tagName==='IMG')url=el.getAttribute('src');else{const v=el.getAttribute('viewBox')?.split(/[ ,]+/).map(Number)||[0,0,1000,500];el.setAttribute('xmlns','http://www.w3.org/2000/svg');el.setAttribute('width',String(v[2]));el.setAttribute('height',String(v[3]));url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(el)],{type:'image/svg+xml'}));revoke=true;}
    try{const img=new Image();img.src=url;await img.decode();const max=el.classList.contains('registration-cover')?1060:sheet.querySelectorAll('svg,img').length>1?410:650;const height=Math.min(max,1080*img.naturalHeight/img.naturalWidth),width=height*img.naturalWidth/img.naturalHeight;c.drawImage(img,55+(1080-width)/2,y,width,height);y+=height+20;}finally{if(revoke)URL.revokeObjectURL(url);}
   }else if(el.tagName==='TABLE'){
    const cols=el.rows[0]?.cells.length||1,weights=cols===2?[.31,.69]:cols===3?[.23,.3,.47]:cols===4?[.22,.4,.16,.22]:cols===5?[.2,.35,.15,.1,.2]:Array(cols).fill(1/cols),widths=Array.from({length:cols},(_,i)=>1080*(weights[i]??1/cols));
    for(const row of el.rows){const header=row.parentElement.tagName==='THEAD',lines=[...row.cells].map((cell,i)=>wrap(cell.textContent.trim(),17,widths[i]-20)),height=Math.max(...lines.map(a=>a.length))*24+16;let x=55;c.fillStyle=header?'#145c4a':'#f0f6f3';c.fillRect(x,y,1080,height);for(let i=0;i<cols;i++){c.strokeStyle='#cadbd3';c.strokeRect(x,y,widths[i],height);c.font=`${header?'700':'400'} 17px sans-serif`;c.fillStyle=header?'white':'#173d36';lines[i].forEach((line,k)=>c.fillText(line,x+10,y+23+k*24));x+=widths[i];}y+=height;}y+=16;
   }else if(el.tagName==='H2')text(el.textContent,25,true);else if(el.tagName==='P')text(el.textContent,18);
  }
  if(y>5400)throw Error('출력 페이지가 너무 깁니다. 부재 목록을 나누어 다시 생성하세요.');
  const output=document.createElement('canvas');output.width=1190;output.height=1684;const out=output.getContext('2d');out.fillStyle='white';out.fillRect(0,0,1190,1684);const scale=Math.min(1,1550/Math.max(1550,y));out.drawImage(canvas,0,0,1190,y,(1190-1190*scale)/2,0,1190*scale,y*scale);out.font='17px sans-serif';out.fillStyle='#567067';out.fillText(`자이온솔라 · ${index+1} / ${sheets.length} · 입력안 / 실측 및 구조 검토 전`,55,1640);
  const dataUrl=output.toDataURL('image/jpeg',.94),bytes=Uint8Array.from(atob(dataUrl.split(',')[1]),c=>c.charCodeAt(0));pages.push({title:sheet.dataset.title||sheet.querySelector('h1')?.textContent||String(index+1),dataUrl,bytes,text:sheet.innerText||sheet.textContent,contentScale:scale});
 }
 if(!pages.length)throw Error('출력할 제안서가 없습니다.');return {pdf:encodePdf(pages.map(p=>p.bytes),1190,1684),pages};
}
export async function proposalPdf(html){return (await proposalArtifacts(html)).pdf;}
export async function svgPng(svg){
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');canvas.width=1800;canvas.height=Math.max(1,Math.round(1800*img.naturalHeight/img.naturalWidth));const c=canvas.getContext('2d');c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(img,0,0,canvas.width,canvas.height);return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('도형 PNG 생성 실패')),'image/png'));}finally{URL.revokeObjectURL(url);}
}
