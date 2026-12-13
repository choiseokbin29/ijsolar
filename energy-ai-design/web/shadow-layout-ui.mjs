import {designSnapshot} from './design-state.mjs';
import {detailFormat as f,detailEscape as esc} from './detail-dimensions.mjs';
const modeName=x=>({continuous:'연속형',repeated:'인삼밭식',stairs:'계단식'}[x]||x),axisName=x=>x==='depth'?'기준선 나란히':'기준선 직각';
function install(){
 const planner=document.getElementById('structurePlanner');if(!planner)return false;if(document.getElementById('shadowLayoutWorkshop'))return true;
 const root=document.createElement('section');root.id='shadowLayoutWorkshop';root.innerHTML=`<style>#shadowLayoutWorkshop{border:2px solid #286c58;border-radius:8px;padding:10px;margin:10px 0;background:#f7fbf9}#shadowLayoutWorkshop .sl-fields{display:flex;gap:8px;flex-wrap:wrap}#shadowLayoutWorkshop label{display:flex;flex-direction:column;flex:1 1 140px}#shadowLayoutWorkshop [hidden]{display:none!important}#shadowLayoutWorkshop input,#shadowLayoutWorkshop select{min-height:38px;width:100%}#shadowLayoutWorkshop table{font-size:12px;border-collapse:collapse;width:100%}#shadowLayoutWorkshop td,#shadowLayoutWorkshop th{padding:5px;border:1px solid #bed5ca}#shadowLayoutWorkshop .sl-scroll{overflow:auto;max-height:330px;margin:8px 0}#layoutShapePreview{margin:8px 0;background:white;border:1px solid #bed5ca;padding:8px}#layoutShapePreview svg{width:100%;display:block}#layoutShapePreview h3{margin:4px;font-size:15px}</style>
 <h3>패널 배치 설정</h3><div id="slCount" aria-live="polite" style="font-size:13px;font-weight:700;color:#075744"></div><div class="sl-fields">
 <label>높이 구성<select id="slMode"><option value="repeated">인삼밭식 · 같은 시작 높이 반복</option><option value="continuous">연속형 · 한 경사면으로 이어짐</option><option value="stairs">계단식 · 시작 높이 누적 상승</option><option value="compare">12가지 자동 비교 (방식×배열×패널 방향)</option></select></label>
 <label>배열 방향<select id="slAxis"><option value="depth">건물 기준선 나란히</option><option value="width">건물 기준선 직각</option></select></label>
 <label>패널 경사방향<select id="slOrientation"><option value="portrait">긴 변이 경사방향</option><option value="landscape">짧은 변이 경사방향</option></select></label>
 <label>경사 방향으로 쌓는 장수<select id="slRows">${[1,2,3,4,5,6,7,8].map(n=>`<option ${n===2?'selected':''}>${n}</option>`).join('')}<option value="0">경계까지 자동 (연속형)</option></select></label>
 <label id="slStairField">계단식 단별 상승 m<input id="slStairRise" type="number" min="0.01" max="5" step="0.01" value="0.3"></label>
 <label>최대 기둥 높이 m (0=제한 없음)<input id="slMaxHeight" type="number" min="0" step="0.1" value="0"></label>
 <label>음영 간격 적용 · 겨울 남중고도 30°<input id="slShadow" type="checkbox" checked></label></div>
 <div style="display:flex;gap:6px;flex-wrap:wrap" aria-label="배치 방식 빠른 선택"><button type="button" data-quick-layout="compare">3종 비교</button><button type="button" data-quick-layout="continuous">1. 연속형</button><button type="button" data-quick-layout="repeated">2. 인삼밭형</button><button type="button" data-quick-layout="stairs">3. 계단형</button></div><p>비교는 현재 선택 구역 기준입니다. 박공 양면 전체 비교 및 용마루 돌출은 별도 검토가 필요합니다.</p>
 <button id="slApply" type="button">배치 다시 계산</button><p><strong>패널 구성 → 30° 햇빛의 패널 면 간 가림 → 이격 → 반복 줄 수 → 부재·체결 수량</strong></p>
 <p>가로·세로는 배열 방향입니다. 인삼밭식은 각 줄의 앞기둥을 같은 지붕 기준 높이에서 다시 시작하고, 계단식은 단별 상승값을 더합니다. 연속형은 지정한 장수의 한 경사면입니다. 패널 경사각은 아래 ‘패널 각도’ 입력값을 사용합니다.</p>
 <p id="slStatus" role="status"></p><details open><summary>12가지 배치 비교</summary><div id="slComparison" class="sl-scroll"></div></details><details open><summary>각 경사면의 높이·장수·이격</summary><div id="slRowsTable" class="sl-scroll"></div></details>
 <p>정남 태양의 남중고도 30°에서 패널 면끼리의 가림을 검사합니다. 기둥 전체 높이를 바닥까지 투영한 길이를 단 간격으로 사용하지 않습니다. 오전·오후·주변 장애물과 구조 강도는 별도입니다. 12가지 비교는 현재 패널 각도·제외 영역·최대 높이 설정으로 계산합니다. 비교 순서는 장수 → 기둥 높이 → 부재량이며 발전량 순위가 아닙니다. 불규칙 경계는 접촉 후보 탐색이므로 전역 최적해를 보장하지 않습니다.</p>`;
 (planner.querySelector('.studio-properties')||planner).prepend(root);
 const section=document.createElement('section');section.id='layoutShapePreview';(planner.querySelector('#structureScene')||planner).before(section);
 const el=id=>document.getElementById(id),table=(heads,rows)=>'<table><tr>'+heads.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</table>';
 function fields(){el('slStairField').hidden=!['stairs','compare'].includes(el('slMode').value);el('slStairRise').disabled=el('slStairField').hidden;el('slAxis').disabled=el('slMode').value==='compare';el('slOrientation').disabled=el('slMode').value==='compare';}
 function draw(r){const s=r.structure,p=s.packing,pts=[...s.posts.flatMap(x=>[x.a,x.b]),...r.panels.flatMap(x=>x.points3)];if(!pts.length){section.replaceChildren();return;}const ys=pts.map(p=>p[1]),zs=pts.map(p=>p[2]),loY=Math.min(...ys),hiY=Math.max(...ys),loZ=Math.min(...zs),hiZ=Math.max(...zs),scale=Math.min(700/Math.max(1,hiY-loY),145/Math.max(1,hiZ-loZ)),xy=q=>[40+(q[1]-loY)*scale,205-(q[2]-loZ)*scale],line=(a,b,color,w)=>{const q=xy(a),v=xy(b);return `<line x1="${q[0]}" y1="${q[1]}" x2="${v[0]}" y2="${v[1]}" stroke="${color}" stroke-width="${w}"/>`;};let out='';
 for(const b of s.blocks){const posts=s.posts.filter(x=>x.tier===b.index),minX=Math.min(...posts.map(x=>x.a[0]));for(const x of posts.filter(x=>Math.abs(x.a[0]-minX)<1e-6))out+=line(x.a,x.b,'#677b86',2);const panels=r.panels.filter(x=>x.tier===b.index),left=Math.min(...panels.flatMap(x=>x.points3.map(q=>q[0])));for(const x of panels.filter(x=>Math.abs(x.points3[0][0]-left)<1e-6))out+=line(x.points3[0],x.points3[3],'#1673a5',4);const q=xy(b.points3[0]);out+=`<text x="${q[0]}" y="${Math.max(36,q[1]-10)}" font-size="10">${b.index+1}</text>`;}
 section.innerHTML=`<h3>${esc(modeName(p.mode))} · 실제 높이 단면 · ${s.blocks.length}경사면 / ${r.panels.length}장</h3><svg viewBox="0 0 800 235" role="img" aria-label="${esc(modeName(p.mode))} 패널과 기둥의 실제 높이 단면"><rect width="800" height="235" fill="white"/><text x="20" y="20" fill="#284c42" font-size="12">높이 구성: ${esc(modeName(p.mode))} / 경사 ${f(s.cfg.panelTilt)}° / 태양 남중고도 30°</text>${out}<text x="20" y="228" font-size="11">파랑: 패널 면 · 회색: 기둥 / 실제 모델 좌표의 단면</text></svg>`;
 }
 let previous=null;
 const resetCounts=()=>{previous=null;};
 for(const event of ['parcel-plan','parcel-plan-clear','project-restored'])window.addEventListener(event,resetCounts,true);
 function show(){
  const all=designSnapshot(),roof=el('roofSurfaceDesign');
  const building=Number(roof?.dataset.roofIndex),faceIndex=Number(roof?.dataset.faceIndex);
  const hasRoof=roof&&!roof.hidden&&Number.isInteger(building);
  const r=all?.mixed?all.zonePlans?.find(z=>z.roofIndex===building&&z.activeRoofFace===faceIndex):all;
  const p=r?.structure?.packing,cfg=r?.structure?.cfg;
  const count=hasRoof?Number(roof.dataset.facePanels):all?.panels?.length||0;
  const total=all?.panels?.length||0;
  const scope=hasRoof?'건물 '+(building+1)+' · '+String.fromCharCode(65+faceIndex)+'면':'전체';
  const ready=hasRoof?roof.dataset.placed==='true'&&!!all?.roofSurfaces?.length:!!total;
  const delta=(before,after)=>before===after?'':(' ('+(after>before?'+':'')+(after-before)+'장)');
  const key=scope+'-'+!!all?.mixed;
  const prev=previous?.key===key?previous:null;
  const old=prev&&prev.count===count&&prev.total===total?prev.baseline:prev;
  const selected=scope+' '+count+'장'+(old?delta(old.count,count):'');
  const sum='전체 '+total+'장'+(old?delta(old.total,total):'');
  const message=ready?(hasRoof?selected+'  /  ':'')+sum+' · '+f(all.kw||0)+' kW':hasRoof?scope+' · 패널 배치 전':'주소와 설치 영역을 선택하세요.';
  el('slCount').textContent=ready&&hasRoof?selected:message;
  const output=el('roofLiveCount');if(output)output.textContent=message;
  if(ready)previous={key,count,total,baseline:old?{count:old.count,total:old.total}:null};
  if(!p){
   el('slComparison').replaceChildren();
   el('slStatus').textContent=hasRoof?(ready?'배치 설정을 확인한 뒤 다시 계산하세요.':'지도에서 패널 배치를 누르세요.'):total?'현재 배치 기준':'주소와 설치 영역을 선택하세요.';
   el('slRowsTable').replaceChildren();section.replaceChildren();return;
  }
 const current=p.algorithm==='shadow-pack-v3';el('slMode').value=cfg.requestedLayoutMode==='compare'?'compare':p.mode;el('slRows').value=String(cfg.panelsPerRack??2);el('slAxis').value=p.axis;el('slOrientation').value=cfg.moduleOrientation||'portrait';el('slShadow').checked=p.reserveShadow;el('slMaxHeight').value=String(cfg.maxPostHeight??0);el('slStairRise').value=String(cfg.stairRise??.3);fields();
 const face=r.structure.frame,v=face.v,E=face.ex[0]*v[0]+face.ey[0]*v[1],N=face.ex[1]*v[0]+face.ey[1]*v[1],bearing=(Math.atan2(-E,-N)*180/Math.PI+360)%360;
 el('slStatus').textContent=`음영 간격 ${cfg.reserveShadow?'적용':'꺼짐 · 음영 간격 미확보'} · ${current?'패널 면 기준':'이전 지붕면 기준 · 표준 계산으로 전환 필요'} · ${modeName(p.mode)} / ${axisName(p.axis)} · ${p.rows.length}경사면 · ${r.panels.length}장 / ${f(r.kw)}kW · 한 경사면 ${[...new Set(p.rows.map(x=>x.panelsAlongSlope))].join('/')}장 · 경사방향 ${f(r.parameters.moduleLength)}mm · 패널 향 ${f(bearing)}°`;
 el('slRowsTable').innerHTML=table(['경사면','경사방향×가로','패널 수','수평 깊이 m','앞/뒤 기둥 m','누적 상승 m','앞줄과 빈 간격 m','시작점 간격 m'],p.rows.map(x=>[x.row,x.panelsAlongSlope+'×'+x.columns,x.panels,f(x.depth_m),f(x.frontPost_m)+' / '+f(x.rearPost_m),f(x.heightIncrement_m||0),x.gapBefore_m===null?'첫 줄':f(x.gapBefore_m),x.pitchBefore_m===null?'—':f(x.pitchBefore_m)]));draw(r);
 }
 let timer;function apply(){clearTimeout(timer);fields();for(const id of ['slMaxHeight',...(['stairs','compare'].includes(el('slMode').value)?['slStairRise']:[])])if(el(id).value===''||!el(id).checkValidity())return;if(el('slMode').value!=='continuous'&&el('slRows').value==='0')el('slRows').value='2';window.dispatchEvent(new CustomEvent('apply-shadow-layout',{detail:{reserveShadow:el('slShadow').checked,layoutMode:el('slMode').value,axis:el('slAxis').value,moduleOrientation:el('slOrientation').value,panelsPerRack:Number(el('slRows').value),stairRise:Number(el('slStairRise').value),maxPostHeight:Number(el('slMaxHeight').value)}}));}
 for(const btn of root.querySelectorAll('[data-quick-layout]'))btn.addEventListener('click',()=>{const mode=btn.dataset.quickLayout;el('slMode').value=mode;if(mode==='continuous')el('slRows').value='0';if(mode==='repeated')el('slAxis').value='width';apply();});
 el('slApply').onclick=apply;for(const id of ['slMode','slAxis','slRows','slOrientation','slMaxHeight','slStairRise','slShadow'])el(id).addEventListener('change',apply);for(const id of ['slMaxHeight','slStairRise'])el(id).addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(apply,350)});
 window.addEventListener('structure-packing-comparison',({detail})=>{el('slComparison').innerHTML=table(['높이 구성·방향','패널 경사방향','경사면 수','패널 수','용량 kW','최대 기둥 m','부재 m','빈 간격 m','확인'],detail.comparisons.map(c=>[modeName(c.mode)+' / '+axisName(c.axis),c.moduleOrientation==='landscape'?'짧은 변':'긴 변',c.tiers??'—',c.count??'—',c.kw===undefined?'—':f(c.kw),c.height===undefined?'—':f(c.height),c.material===undefined?'—':f(c.material),c.gapMin===null?'해당 없음':c.gapMin===undefined?'—':f(c.gapMin)+'~'+f(c.gapMax),c.eligible?(c.mode===detail.selected?.mode&&c.axis===detail.selected?.axis&&c.moduleOrientation===detail.selected?.moduleOrientation&&c.tiers===detail.selected?.tiers?'추천 적용':'배치 가능'):c.reasons.join(' / ')]));});window.addEventListener('solar-layout',show);
 window.addEventListener('structure-config-sync',({detail:c})=>{
  if(!c)return;
  for(const [id,key] of Object.entries({slMode:'layoutMode',slAxis:'axis',slRows:'panelsPerRack',slOrientation:'moduleOrientation',slMaxHeight:'maxPostHeight',slStairRise:'stairRise'})){
   if(c[key]!=null&&document.activeElement!==el(id))el(id).value=String(c[key]);
  }
  el('slShadow').checked=c.reserveShadow!==false;fields();
 });
 window.addEventListener('roof-count-ready',show);fields();show();return true;
}
if(!install()){const observer=new MutationObserver(()=>{if(install())observer.disconnect()});observer.observe(document.body,{childList:true,subtree:true});}
