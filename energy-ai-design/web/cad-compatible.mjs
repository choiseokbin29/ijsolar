// SVG-only 2D viewing: works without WebGPU, WebGL or a graphics driver.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function compatibleDrawing(exchange){
 if(exchange?.schema!=='energy-cad-exchange/1'||exchange.units!=='mm')throw Error('2D 전달 자료를 확인하세요.');
 const points=exchange.entities.flatMap(e=>e.type==='line'?[e.a_mm,e.b_mm]:e.points_mm);
 if(!points.length||points.some(p=>!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)))throw Error('2D 도면 좌표를 확인하세요.');
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),minY=Math.min(...ys),w=Math.max(1,Math.max(...xs)-minX),h=Math.max(1,Math.max(...ys)-minY),pad=Math.max(w,h)*.05;
 const colors={ROOF:'#14634d',PANEL:'#287fb1',POST:'#737c88',BASE:'#bb7329',RAIL:'#008c83',BRACE:'#9b49b9'};
 const shapes=exchange.entities.map(e=>{const attrs=`data-entity="${esc(e.id)}" data-layer="${esc(e.layer)}" tabindex="0" role="button" aria-label="${esc(e.id+' '+e.layer)}" vector-effect="non-scaling-stroke" stroke="${colors[e.layer]||'#333'}" stroke-width="1.3"`;
 if(e.type==='line'&&Math.hypot(e.a_mm[0]-e.b_mm[0],e.a_mm[1]-e.b_mm[1])<1e-6)return `<circle ${attrs} cx="${e.a_mm[0]}" cy="${-e.a_mm[1]}" r="50" fill="white"/>`;
 if(e.type==='line')return `<line ${attrs} x1="${e.a_mm[0]}" y1="${-e.a_mm[1]}" x2="${e.b_mm[0]}" y2="${-e.b_mm[1]}"/>`;
 return `<polygon ${attrs} points="${e.points_mm.map(p=>p[0]+','+-p[1]).join(' ')}" fill="${e.layer==='PANEL'?'#69add330':'none'}"/>`;}).join('');
 return {viewBox:[minX-pad,-minY-h-pad,w+pad*2,h+pad*2],shapes};
}
export function installCompatibleViewer(container,exchange,onSelect=()=>{}){
 const model=compatibleDrawing(exchange),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('aria-label','호환 2D 설계 도면');svg.setAttribute('role','img');svg.innerHTML=model.shapes;container.replaceChildren(svg);let view=[...model.viewBox],drag=null,moved=false;
 const draw=()=>svg.setAttribute('viewBox',view.join(' '));draw();
 const at=e=>{const r=svg.getBoundingClientRect(),scale=Math.max(view[2]/r.width,view[3]/r.height);return [view[0]+view[2]/2+(e.clientX-r.left-r.width/2)*scale,view[1]+view[3]/2+(e.clientY-r.top-r.height/2)*scale];};
 const select=e=>{const id=e.target.closest('[data-entity]')?.dataset.entity;if(!id)return;for(const item of svg.querySelectorAll('[data-entity]'))item.classList.toggle('selected',item.dataset.entity===id);onSelect(exchange.entities.find(x=>x.id===id));};
 svg.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,start:at(e),view:[...view],target:e.target,x:e.clientX,y:e.clientY};moved=false;svg.setPointerCapture(e.pointerId);});
 svg.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)moved=true;const p=at(e);view[0]+=drag.start[0]-p[0];view[1]+=drag.start[1]-p[1];draw();});
 const end=e=>{if(drag?.id!==e.pointerId)return;if(!moved)select({target:drag.target});drag=null;if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);};
 svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',()=>{drag=null;});
 svg.addEventListener('click',e=>{if(!moved)select(e);});svg.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(e);}});
 const zoom=(factor,p=[view[0]+view[2]/2,view[1]+view[3]/2])=>{const width=Math.min(model.viewBox[2]*20,Math.max(model.viewBox[2]/100,view[2]*factor)),f=width/view[2];view=[p[0]+(view[0]-p[0])*f,p[1]+(view[1]-p[1])*f,width,view[3]*f];draw();};
 svg.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.12:1/1.12,at(e));},{passive:false});
 return {zoom,fit(){view=[...model.viewBox];draw();},layer(name,visible){for(const e of svg.querySelectorAll('[data-layer]'))if(e.dataset.layer===name)e.style.display=visible?'':'none';}};
}
