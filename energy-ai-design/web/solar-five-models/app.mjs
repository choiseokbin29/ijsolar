import {bundleFiles,makeZip} from './download-bundle.mjs';
import {drawingSheets,sheetSvg,sheetsDxf} from './drawing-sheets.mjs';
import {setupShared} from './shared.mjs';
import {models,buildModel,segments,dxf,sketchupRuby} from './models.mjs';
const form=document.querySelector('form'),svg=document.querySelector('svg'),status=document.querySelector('#status'),table=document.querySelector('#table');
form.elements.model.innerHTML=models.map(m=>`<option value="${m.id}">${m.name}</option>`).join('');
const fields=[['bearing','建物 회전각 °'.replace('建物','건물'),0],['setback','외곽 이격 m',.5],['moduleWidth','패널 폭 mm',1304],['moduleLength','패널 길이 mm',2384],['gap','패널 간격 mm',20],['watts','패널 출력 W',730],['postSpacing','기둥 최대 간격 m',2.8],['baseSpacing','깊이방향 기둥 최대 간격 m',3],['railSpacing','C형강 최대 간격 m',1.2],['panelsPerRack','한 경사면 패널 장수 (0=연속형 자동)',2],['stairRise','계단식 단별 상승 m',.3]];
document.querySelector('#extra').innerHTML=fields.map(([k,l,v])=>`<label>${l}<input name="${k}" type="number" step="any" value="${v}" required></label>`).join('')+'<label>패널 경사방향<select name="moduleOrientation"><option value="portrait">긴 변 경사방향</option><option value="landscape">짧은 변 경사방향</option></select></label>';
const candidateBox=document.createElement('div');candidateBox.className='full';candidateBox.innerHTML='<label class="check"><input id="recommendTiers" name="recommendTiers" type="checkbox" checked>추천 단 수 자동 선택</label><label>설치 가능한 단 수<select id="tierCandidates"></select></label><p id="tierCandidateNote" class="note"></p>';
form.elements.tiers.closest('label').after(candidateBox);
form.elements.tiers.closest('label').hidden=true;
const candidateSelect=document.getElementById('tierCandidates'),recommend=document.getElementById('recommendTiers');
let candidateKey='',candidateResults=[];
function chooseTiers(p){
 const key=JSON.stringify([form.elements.model.value,Object.fromEntries(Object.entries(p).filter(([k])=>!['tiers','recommendTiers'].includes(k)))]);
 if(key!==candidateKey){
  candidateKey=key;candidateResults=[];
  const ph=(p.moduleOrientation==='landscape'?p.moduleWidth:p.moduleLength)/1000*Math.cos(p.tilt*Math.PI/180),limit=Math.floor(Math.hypot(p.width,p.depth)/Math.max(.001,ph));
  for(let tiers=1;tiers<=limit;tiers++){try{const r=buildModel(form.elements.model.value,{...p,tiers});candidateResults.push({tiers,count:r.panels.length,height:Math.max(...r.structure.blocks.map(b=>b.rearPost))})}catch{}}
 }
 if(!candidateResults.length){candidateSelect.replaceChildren();throw Error('현재 크기·각도·이격·음영 조건에 맞는 단 수가 없습니다.')}
 const ranked=[...candidateResults].sort((a,b)=>b.count-a.count||a.height-b.height||a.tiers-b.tiers),best=ranked[0];
 let selected=recommend.checked?best.tiers:Number(p.tiers);
 if(!candidateResults.some(c=>c.tiers===selected))selected=best.tiers;
 candidateSelect.innerHTML=candidateResults.map(c=>`<option value="${c.tiers}">${c.tiers}단 · ${c.count}장 · 뒤기둥 ${c.height.toFixed(2)}m${c.tiers===best.tiers?' · 추천':''}</option>`).join('');
 candidateSelect.value=String(selected);candidateSelect.disabled=recommend.checked;form.elements.tiers.value=selected;p.tiers=selected;
 document.getElementById('tierCandidateNote').textContent=`가능한 배치 ${candidateResults.length}개. 추천 기준: 패널 장수 우선 → 뒤기둥 높이 → 단 수. 현재 입력 경계와 30° 정남 태양 음영 설정 기준이며 구조 안전 판정은 포함하지 않습니다.`;
}
candidateSelect.addEventListener('change',()=>{form.elements.tiers.value=candidateSelect.value;update()});
let result,view='iso',yaw=-.65,elev=.65,zoom=1;
const fmt=x=>Number(x).toLocaleString('ko-KR',{maximumFractionDigits:2});
function update(){try{if(!form.checkValidity())throw Error('입력한 수치 범위를 확인하세요.');const p={};for(const input of form.querySelectorAll('input'))p[input.name]=input.type==='checkbox'?input.checked:Number(input.value);p.tiers=Number(form.elements.tiers.value);p.moduleOrientation=form.elements.moduleOrientation.value;const az=form.elements.azimuth.value;if(az)p.azimuth=az==='custom'?Number(form.elements.customAzimuth.value):Number(az);chooseTiers(p);result=buildModel(form.elements.model.value,p);status.textContent=`${result.template.name} · ${result.panels.length}장 / ${fmt(result.kw)}kW · 기둥 ${result.structure.posts.length}개`;const s=result.structure;table.innerHTML='<table><tr><th>단</th><th>장수</th><th>폭×수평깊이 m</th><th>앞/뒤 높이 m</th><th>다음 단 간격 m</th></tr>'+s.blocks.map((b,i)=>`<tr><td>${i+1}</td><td>${b.panels.length}</td><td>${fmt(b.rect[2])} × ${fmt(b.rect[3])}</td><td>${fmt(b.frontPost)} / ${fmt(b.rearPost)}</td><td>${s.blocks[i+1]?fmt(s.blocks[i+1].rect[1]-b.rect[1]-b.rect[3]):'—'}</td></tr>`).join('')+'</table><p>'+[['기둥',s.posts],['베이스',s.members.filter(m=>m.kind==='base')],['C형강',s.members.filter(m=>m.kind==='rail')]].map(([name,a])=>`${name} ${a.length}개 / 총 ${fmt(a.reduce((n,m)=>n+Math.hypot(...m.a.map((v,i)=>v-m.b[i])),0))}m`).join(' · ')+'</p>';paint();for(const b of document.querySelectorAll('#json,#dxf,#ruby'))b.disabled=false;}catch(e){result=null;status.textContent=e.message;svg.replaceChildren();table.replaceChildren();for(const b of document.querySelectorAll('#json,#dxf,#ruby'))b.disabled=true;}}
function paint(){if(!result)return;const lines=segments(result),pts=lines.flatMap(l=>[l.a,l.b]),center=[0,1,2].map(i=>(Math.min(...pts.map(p=>p[i]))+Math.max(...pts.map(p=>p[i])))/2);const project=p=>{const [x,y,z]=p.map((v,i)=>v-center[i]);if(view==='plan')return[x,-y];if(view==='front')return[x,-z];if(view==='side')return[y,-z];if(view==='rear')return[-x,-z];return[x*Math.cos(yaw)-y*Math.sin(yaw),(x*Math.sin(yaw)+y*Math.cos(yaw))*Math.sin(elev)-z*Math.cos(elev)];};const ps=pts.map(project),scale=Math.min(880/Math.max(1,...ps.map(p=>p[0]*2),...ps.map(p=>-p[0]*2)),380/Math.max(1,...ps.map(p=>p[1]*2),...ps.map(p=>-p[1]*2)))*zoom,to=p=>{const q=project(p);return[500+q[0]*scale,250+q[1]*scale]},colors={BUILDING:'#174c3c',SETBACK:'#e78a23',POST:'#6a7787',BASE:'#ca8138',RAIL:'#108c87',PANEL:'#246d9c'};svg.innerHTML=lines.filter(l=>l.layer!=='PANEL').map(l=>{const a=to(l.a),b=to(l.b);return`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${colors[l.layer]}" stroke-width="${l.layer==='BUILDING'?3:2}" ${l.layer==='SETBACK'?'stroke-dasharray="7 5"':''}/>`}).join('')+result.panels.map(p=>`<polygon points="${p.points3.map(to).map(p=>p.join(',')).join(' ')}" fill="#2689ce" fill-opacity=".25" stroke="#246d9c" stroke-width=".8"/>`).join('');}
form.elements.model.addEventListener('change',()=>{const preset=models.find(m=>m.id===form.elements.model.value);recommend.checked=true;form.elements.tiers.value=preset.tiers;update();});
form.addEventListener('submit',e=>e.preventDefault());form.addEventListener('input',update);form.addEventListener('change',update);document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;paint()});document.querySelector('#reset').onclick=()=>{view='iso';yaw=-.65;elev=.65;zoom=1;paint()};
function save(text,type,ext){if(!result)return;const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=`solar-${result.template.id}.${ext}`;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
document.querySelector('#json').onclick=()=>save(JSON.stringify({model:result.template.id,parameters:result.parameters},null,2),'application/json','json');document.querySelector('#dxf').onclick=()=>save(sheetsDxf(drawingSheets(result)),'application/dxf','dxf');document.querySelector('#ruby').onclick=()=>document.querySelector('#bundle').click();
const pointers=new Map();let gesture;function start(){const a=[...pointers.values()];gesture=a.length===1?{x:a[0][0],y:a[0][1],yaw,elev}:a.length===2?{dist:Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),zoom}:null;}
svg.onpointerdown=e=>{if(e.button!==0)return;svg.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);start();};svg.onpointermove=e=>{if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,[e.clientX,e.clientY]);const a=[...pointers.values()];if(a.length===1){view='iso';yaw=gesture.yaw+(a[0][0]-gesture.x)*.008;elev=Math.max(.1,Math.min(1.45,gesture.elev+(a[0][1]-gesture.y)*.006));}else if(a.length===2)zoom=Math.max(.4,Math.min(4,gesture.zoom*Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])/Math.max(1,gesture.dist)));paint();};svg.onpointerup=svg.onpointercancel=svg.onlostpointercapture=e=>{pointers.delete(e.pointerId);start();};svg.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.4,Math.min(4,zoom*Math.exp(-e.deltaY*.001)));paint();},{passive:false});update();

setupShared(()=>result);

const bundleButton=document.querySelector('#bundle');bundleButton.onclick=async()=>{bundleButton.disabled=true;const snapshot=result;try{if(!snapshot)throw Error('입력값을 확인하세요.');status.textContent='현재 수치로 치수 도면·SKP·PDF·물량표 생성 중…';const files=await bundleFiles(snapshot),blob=await makeZip(files),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='solar-structure-complete.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);status.textContent='치수 도면 5종·SKP·PDF·물량표 묶음 생성 완료';}catch(e){status.textContent='다운로드 실패: '+e.message}finally{bundleButton.disabled=false}};
const oldPaint=paint;paint=function(){oldPaint();if(result){const sheet=drawingSheets(result).find(s=>s.view===view);if(sheet&&view!=='iso')svg.innerHTML=sheetSvg(sheet).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');svg.setAttribute('viewBox','0 0 1000 600');}};paint();

// Parameter editing history is shared by every view and export.
const editor=document.createElement('section');editor.innerHTML=`<nav><button type="button" id="editUndo">되돌리기</button><button type="button" id="editRedo">다시 실행</button><button type="button" id="editLoad">저장한 작업 불러오기</button></nav><input id="editFile" type="file" accept=".json,application/json" hidden><p class="note">수치 편집: 위 입력값을 변경하면 2D 치수 도면·3D 모델·다운로드가 같은 설계값으로 갱신됩니다. 개별 부재 이동은 아직 지원하지 않습니다.</p>`;
form.after(editor);
const snapshot=()=>JSON.stringify({model:form.elements.model.value,parameters:Object.fromEntries([...form.querySelectorAll('input,select')].filter(e=>e.name!=='model').map(e=>[e.name,e.type==='checkbox'?e.checked:e.value]))});
let history=[snapshot()],position=0,restoring=false;
function historyButtons(){document.getElementById('editUndo').disabled=position===0;document.getElementById('editRedo').disabled=position===history.length-1}
function restore(value){restoring=true;try{const data=JSON.parse(value);if(!models.some(m=>m.id===data.model))throw Error('지원하지 않는 구조물 모델입니다.');form.elements.model.value=data.model;for(const [k,v] of Object.entries(data.parameters||{})){const e=form.elements.namedItem(k);if(!e)continue;if(e.type==='checkbox')e.checked=!!v;else e.value=String(v)}update()}finally{restoring=false}historyButtons()}
function record(){if(restoring)return;const value=snapshot();if(value===history[position])return;history=history.slice(0,position+1);history.push(value);position++;historyButtons()}
form.addEventListener('change',record);
document.getElementById('editUndo').onclick=()=>{if(position>0)restore(history[--position])};
document.getElementById('editRedo').onclick=()=>{if(position<history.length-1)restore(history[++position])};
const file=document.getElementById('editFile');document.getElementById('editLoad').onclick=()=>file.click();file.onchange=async()=>{try{if(!file.files[0])return;const text=await file.files[0].text(),data=JSON.parse(text);if(!data.parameters||!models.some(m=>m.id===data.model))throw Error('이 화면에서 저장한 작업 JSON을 선택하세요.');const previous=snapshot();try{restore(text);if(!result)throw Error('작업값의 수치 범위를 확인하세요.')}catch(e){restore(previous);throw e}record()}catch(e){status.textContent='불러오기 실패: '+e.message}finally{file.value=''}};
document.querySelector('#json').onclick=()=>save(snapshot(),'application/json','json');historyButtons();

if(new URLSearchParams(location.search).has("embedded")){document.querySelector("main>a")?.remove();document.querySelector("header small")?.remove();}
