import {boundaryMeasurements} from '/report.mjs';
const host=document.getElementById('solarProposal');
let boundary=null,design=null;
host.innerHTML=`<style>#solarProposal svg{height:auto;background:#f3f7fa}#solarProposal .kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#solarProposal .kpis div{padding:14px;background:#eef5f2;border-radius:10px}#solarProposal .kpis strong{display:block;font-size:1.25rem}#solarProposal input[type=number]{width:125px}#solarProposal p{line-height:1.65}@media(max-width:520px){#solarProposal .kpis{grid-template-columns:repeat(3,minmax(0,1fr))}#solarProposal .kpis div{padding:8px;font-size:13px}#solarProposal .kpis strong{font-size:16px}}@media print{body.plan-print *{visibility:hidden}body.plan-print #solarProposal,body.plan-print #solarProposal *{visibility:visible}body.plan-print #solarProposal{position:absolute;left:0;top:0;width:100%;border:0}body.plan-print #solarProposal .no-print{display:none}}</style>
<p>ENERGY AI · 고객 제안</p><h2>태양광 복합활용 기획안</h2><p id="planAddress">상단에서 실제 지번을 검색하세요.</p><p id="planBasis">검색한 필지 경계로 면적과 길이를 계산합니다.</p>
<input id="planArea" type="number" hidden readonly><input id="planWidth" type="number" hidden readonly><input id="planDepth" type="number" hidden readonly>
<div class="no-print work"><label>검토용 건폐율(%) <input id="planCoverage" type="number" min="1" max="100" placeholder="확인 후 입력"></label></div>
<div class="no-print"><select id="proposalDesignMode" aria-label="시안 방식"><option value="ground">노지형 태양광</option><option value="roof">건축 후 지붕형</option><option value="off">경계만 보기</option></select></div><p id="coverageNote">건폐율을 확인해 입력하면 건물·주차장 태양광 검토 수량을 계산합니다.</p><div id="planKpis" class="kpis"></div><div id="planDiagram"></div><div id="planSummary"></div>
<p><strong>대지 전체의 활용:</strong> 건물·주차·차량 진입·보행·설비 및 배수 공간을 함께 계획합니다. 태양광 지붕은 건물과 주차구획 위에 나누어 배치합니다.</p>
<p>구상도는 측량도·허가도면이 아닙니다. 두 필지의 공동 이용 가능 여부, 용도지역·도로·이격·건폐율 산정·구조 및 계통 조건 확인 후 배치를 확정합니다. 주차장 지붕도 건축면적에 포함될 가능성을 반영해 별도 검토해야 합니다.</p>
<div class="no-print work"><button id="planDownload">구상도 SVG 다운로드</button><button id="planPrint">고객 기획안 인쇄 / PDF</button><button id="planLookup">선택 필지 토지·건물정보 조회</button></div><p id="planApiStatus" role="status"></p><div id="planApiResults"></div>`;
const get=id=>document.getElementById(id),n=id=>Number(get(id).value);
const fmt=x=>x.toLocaleString('ko-KR',{maximumFractionDigits:1});
function actualDrawing(){
 const polygons=boundary.features.flatMap(f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates);
 const points=polygons.flat(2),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 const left=Math.min(...xs),right=Math.max(...xs),bottom=Math.min(...ys),top=Math.max(...ys),scale=Math.min(860/(right-left||1),460/(top-bottom||1));
 const tx=x=>70+(x-left)*scale,ty=y=>110+(top-y)*scale;
 const layers=design?[...design.buildings.map(b=>`<rect x="${tx(b.x)}" y="${ty(b.y+b.h)}" width="${b.w*scale}" height="${b.h*scale}" fill="#f2dfb9" stroke="#a16a22"/>`),...design.panels.map(p=>`<rect x="${tx(p.x)}" y="${ty(p.y+p.h)}" width="${p.w*scale}" height="${p.h*scale}" fill="#163d68" stroke="#a9c8e7" stroke-width=".6"/>`)].join(''):'';
 const paths=polygons.map((poly,i)=>`<path d="${poly.map(r=>r.map((p,j)=>(j?'L':'M')+tx(p[0])+','+ty(p[1])).join(' ')+' Z').join(' ')}" fill="${i%2?'#dce8f7':'#e0eee7'}" fill-rule="evenodd" stroke="${i%2?'#265c9b':'#176b54'}" stroke-width="3"/>`).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 660" role="img" aria-label="검색한 실제 필지 경계"><rect width="1000" height="660" fill="#f3f7fa"/><g font-family="sans-serif" fill="#16352e"><text x="50" y="45" font-size="27" font-weight="bold">검색 필지 경계 · 좌표 기준</text><text x="50" y="78" font-size="20">동서 ${fmt(n('planWidth'))}m · 남북 ${fmt(n('planDepth'))}m · ${fmt(n('planArea'))}㎡</text>${paths}${layers}<text x="50" y="620" font-size="19">북쪽 위 · 실제 경계 기반 배치 검토안 / 인허가·음영·장애물 미검증</text></g></svg>`;
}
function update(){
 for(const id of ['planDownload','planPrint','planLookup'])get(id).disabled=!boundary;
 if(!boundary){get('planKpis').innerHTML='';get('planDiagram').replaceChildren();get('planSummary').replaceChildren();return;}
 const actual=actualDrawing();get('planDiagram').innerHTML=actual;
 get('planDownload').onclick=()=>{const url=URL.createObjectURL(new Blob([actual],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download='parcel-solar-concept.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const area=n('planArea'),w=n('planWidth'),d=n('planDepth'),coverage=n('planCoverage');
 const count=design?.panels.length??0,kw=design?.kw??0,buildings=design?.buildings??[];
 get('planKpis').innerHTML=`<div>경계 면적<strong>${fmt(area)}㎡ / ${fmt(area/3.305785)}평</strong></div><div>실제 배치 검토 수량<strong>${count}장 / ${fmt(kw)}kW</strong></div><div>계획 건물<strong>${buildings.length}동 / ${fmt(buildings.reduce((s,b)=>s+b.w*b.h,0))}㎡</strong></div>`;
 get('planSummary').textContent=design?`${design.mode==='roof'?'건축 후 지붕형':design.mode==='ground'?'노지형':'경계만 보기'} · 모듈 ${design.watts}W · 경사 ${design.tilt}° · 행 간격 ${design.gap}m · 가장자리 여유 ${design.setback}m. 건축·설치 가능 여부는 별도 확인이 필요합니다.`:'경계 도면에서 배치 조건을 선택하면 시안에 반영됩니다.';
 if(Number.isFinite(coverage)&&coverage>0&&coverage<=100){const p=document.createElement('p');p.textContent=`입력 건폐율 ${coverage}%의 단순 면적 상한: ${fmt(area*coverage/100)}㎡ (법정 기준 확인 전 검토값)`;get('planSummary').append(p);}

}
for(const id of ['planCoverage'])get(id).addEventListener('input',update);
get('planPrint').onclick=()=>{document.body.classList.add('plan-print');window.print();};
window.addEventListener('afterprint',()=>document.body.classList.remove('plan-print'));
for(const [id,show] of [['showBoundary',false],['showProposal',true]])get(id).onclick=()=>{document.body.classList.toggle('proposal-mode',show);get('showBoundary').setAttribute('aria-pressed',String(!show));get('showProposal').setAttribute('aria-pressed',String(show));window.scrollTo({top:0,behavior:'instant'});};
window.addEventListener('parcel-plan',({detail})=>{
 boundary=detail;const polygons=detail.features.flatMap(f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates);const pts=polygons.flat(2),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
 get('planArea').value=boundaryMeasurements(polygons).area.toFixed(1);get('planWidth').value=(Math.max(...xs)-Math.min(...xs)).toFixed(1);get('planDepth').value=(Math.max(...ys)-Math.min(...ys)).toFixed(1);
 get('planAddress').textContent=[...new Set(detail.features.map(f=>f.address).filter(Boolean))].join(' · ');get('planBasis').textContent='불러온 경계 좌표 기준 참고 계산 · 면적은 필지별 합계, 폭은 전체 동서·남북 범위';update();
});
window.addEventListener('parcel-plan-clear',()=>{boundary=null;design=null;for(const id of ['planArea','planWidth','planDepth','planCoverage'])get(id).value='';get('planAddress').textContent='상단에서 실제 지번을 검색하세요.';get('planApiResults').replaceChildren();get('planApiStatus').textContent='';update();});
window.addEventListener('solar-design-result',({detail})=>{design=detail.layout;get('proposalDesignMode').value=design.mode;update();});
get('proposalDesignMode').onchange=()=>{const control=get('pvMode');control.value=get('proposalDesignMode').value;control.dispatchEvent(new Event('change'));};
get('planLookup').onclick=async()=>{
 const pnus=[...new Set(boundary?.features.map(f=>f.pnu).filter(p=>/^\d{19}$/.test(p))??[])];
 if(!pnus.length){get('planApiStatus').textContent='상단에서 실제 필지를 조회하고 선택 필지 함께 보기를 눌러주세요. 추정 주소로는 API 결과를 만들지 않습니다.';return;}
 get('planLookup').disabled=true;get('planApiStatus').textContent='필지별 토지·건물 정보를 조회하고 있습니다.';get('planApiResults').replaceChildren();
 try{for(const pnu of pnus){const r=await fetch('/api/site-info',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pnu})});const data=await r.json();const h=document.createElement('h3');h.textContent='필지 '+pnu;get('planApiResults').append(h);for(const item of data.results??[]){const details=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');summary.textContent=item.name+' · '+item.status;pre.style.whiteSpace='pre-wrap';pre.textContent=item.error||JSON.stringify(item.data,null,2);details.append(summary,pre);get('planApiResults').append(details);}}get('planApiStatus').textContent='조회 결과입니다. 미설정·실패한 항목은 추정값으로 대체하지 않습니다.';}catch{get('planApiStatus').textContent='조회 서버 연결에 실패했습니다. 실제 정보는 확인되지 않았습니다.';}finally{get('planLookup').disabled=false;}
};update();
