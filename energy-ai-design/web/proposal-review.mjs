import {currentEnergyResult} from './solar-energy.mjs';
import {currentElectricalResult,electricalSvg} from './electrical-plan.mjs';
import {reviewPackage} from './assembly-review.mjs';
const esc=v=>String(v??'미확인').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const table=(heads,rows)=>'<table><thead><tr>'+heads.map(v=>'<th>'+esc(v)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const chunks=(a,n)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,i*n+n));
export function proposalReview(r,options={}){
 const energy=currentEnergyResult(r.designRevision),electrical=currentElectricalResult(r.designRevision),assembly=Object.hasOwn(options,'assembly')?options.assembly:(r.structure&&!r.mixed?reviewPackage(r,r.structure.cfg.assemblyReviewInputs):null),pages=[];
 const add=(title,body)=>pages.push(`<section class="sheet" data-title="${esc(title)}"><header><p class="eyebrow">자이온솔라 · 고객 제안 및 행정 참고자료</p><h1>${esc(title)}</h1><p>설계 REV ${esc(r.designRevision)} · 검토용 / 승인·인허가 서류 아님</p></header>${body}</section>`);
 const review=assembly?.review||assembly;
 add('검토 상태 · 제출 준비 확인',table(['검토 항목','현재 상태'],[['배치·부재·접합','현재 설계 도면·물량 참조'],['조립성·구조',assembly?'조립 선별 자료 첨부 / 구조 승인 아님':'자료 없음'],['기상·음영 발전량',energy?'현재 설계 계산 결과 첨부':'현재 설계 재계산 필요'],['전기 결선',electrical?electrical.status:'현재 설계 재검사 필요'],['실측·건축물대장·소유/사용 권원','별도 확인·첨부 필요'],['관할 신청 서식·설계자 검토·서명·날인','별도 준비 필요'],['행정 사이트 제출·접수','미실행']])+`<p>자료 포함 여부와 승인 여부를 구분합니다. 기상·전기 입력 또는 배치 변경 후에는 다시 계산하고 출력하세요. 관할별 필수 서류 목록을 확정하는 기능은 포함하지 않습니다.</p>`);
 if(assembly)add('조립성·구조 검토 참고',`<p>현재 입력으로 생성한 조립성 선별 자료를 reviews/assembly.json에 첨부합니다. 구조해석·안전 승인이 아닙니다.</p>`+table(['항목','값'],Object.entries(review?.summary||{}))) ;
 if(energy){add('기상·음영 발전량 계산',table(['항목','계산 결과'],[['자료 기간',energy.coverage.start+' ~ '+energy.coverage.end],['자료 시간',energy.coverage.hours],['집계 범위',energy.coverage.annual?'대표/입력 기상년':'제공 기간 / 연간 환산 없음'],['DC 용량 kW',energy.capacityKw],['무음영 기준 kWh',energy.totals.unshadedKwh],['음영 반영 kWh',energy.totals.shadedKwh],['차이 kWh',energy.totals.lossKwh],['음영 손실 %',energy.totals.lossFraction*100]])+'<p>입력 기상·장애물·모델의 간이 추정입니다. 발전량 보증이 아닙니다. 상세 입력과 시간별 결과는 reviews/energy.json을 참조하세요.</p>');for(const part of chunks(energy.monthly,12))add('월별 발전량 참고',table(['UTC 월','시간','무음영 kWh','음영 kWh','차이 kWh'],part.map(m=>[m.month,m.hours,m.unshadedKwh,m.shadedKwh,m.lossKwh])));}
 if(electrical){add('전기 단선 구성 · 입력 한도 검토',electricalSvg(electrical)+`<p>현재 상태: ${esc(electrical.status)}. 미결선 ${electrical.unassigned.length}장. ${esc(electrical.scope)}</p>`);for(const part of chunks(electrical.strings,10))add('스트링·패널 번호 대조',table(['스트링','직렬','INV / MPPT','패널 번호'],part.map(s=>[s.id,s.series,s.inverter===null?'미결선':s.inverter+' / '+s.mppt,s.panelIds.join(', ')])));for(const part of chunks(electrical.checks,18))add('전기 입력·계산 한도 대조',table(['항목','계산·입력','조건','한도','상태'],part.map(c=>[c.id,c.actual,c.op,c.limit,c.status])));}
 return {html:pages.join('\n'),data:{schema:'energy-proposal-review/1',designRevision:r.designRevision,assembly,energy,electrical,submissionStatus:'not-submitted'}};
}
