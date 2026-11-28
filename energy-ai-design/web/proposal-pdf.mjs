import {encodePdf} from './report-pdf.mjs';
export async function proposalPdf(html){
 const doc=new DOMParser().parseFromString(html,'text/html'),pages=[];
 if(document.fonts?.ready)await document.fonts.ready;
 for(const sheet of doc.querySelectorAll('.sheet')){
 const canvas=document.createElement('canvas');canvas.width=1190;canvas.height=6000;const c=canvas.getContext('2d');c.fillStyle='white';c.fillRect(0,0,1190,1684);let y=55;
 const text=(str,size=21,bold=false,maxWidth=1080)=>{c.font=`${bold?'700':'400'} ${size}px sans-serif`;c.fillStyle='#173d36';let line='';for(const ch of String(str)){if(ch==='\n'||(line&&c.measureText(line+ch).width>maxWidth)){c.fillText(line,55,y+size);y+=size*1.4;line='';if(ch==='\n')continue}line+=ch}if(line){c.fillText(line,55,y+size);y+=size*1.4}y+=6;};
 for(const el of sheet.children){
 if(el.tagName==='HEADER'){text(el.querySelector('.eyebrow')?.textContent||'자이온솔라 · 고객 제안 자료',19);text(el.querySelector('h1')?.textContent||'',34,true);for(const e of el.querySelectorAll('p,.byline'))text(e.textContent,19);y+=12;}
 else if(el.tagName==='IMG'||el.tagName==='svg'||el.localName==='svg'){
 let url,revoke=false;if(el.tagName==='IMG'){url=el.getAttribute('src')}else{el.setAttribute('width','1080');el.setAttribute('height','500');url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(el)],{type:'image/svg+xml'}));revoke=true;}
 try{const img=new Image();img.src=url;await img.decode();const height=Math.min(el.classList.contains('registration-cover')?1140:500,1080*img.naturalHeight/img.naturalWidth),width=height*img.naturalWidth/img.naturalHeight;c.drawImage(img,55+(1080-width)/2,y,width,height);y+=height+18;}finally{if(revoke)URL.revokeObjectURL(url)}
 }else if(el.tagName==='TABLE'){
 for(const row of el.rows){const vals=[...row.cells].map(e=>e.textContent.trim());text(vals.join('  |  '),18,false);c.strokeStyle='#d1ded7';c.beginPath();c.moveTo(55,y);c.lineTo(1135,y);c.stroke();y+=5;}
 }else if(el.tagName==='H2')text(el.textContent,25,true);
 else if(el.tagName==='P')text(el.textContent,18);
 else if(el.tagName==='FOOTER'){/* footer is drawn on the fitted page */}
 }
 const output=document.createElement('canvas');output.width=1190;output.height=1684;const out=output.getContext('2d');out.fillStyle='white';out.fillRect(0,0,1190,1684);const contentHeight=Math.max(1684,Math.ceil(y+90));if(contentHeight>6000)throw Error('보고서 내용이 너무 깁니다.');const scale=Math.min(1,1570/(contentHeight-55));out.drawImage(canvas,0,0,1190,Math.min(contentHeight,6000),(1190-1190*scale)/2,0,1190*scale,Math.min(contentHeight,6000)*scale);out.font='18px sans-serif';out.fillStyle='#567067';out.fillText('자이온솔라 · 대표 조득제 · '+(pages.length+1)+' / '+doc.querySelectorAll('.sheet').length,55,1640);
 const bytes=atob(output.toDataURL('image/jpeg',.93).split(',')[1]);pages.push(Uint8Array.from(bytes,c=>c.charCodeAt(0)));
 }
 if(!pages.length)throw Error('출력할 제안서가 없습니다.');return encodePdf(pages,1190,1684);
}
