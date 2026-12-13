import {DESIGN_ROWS,FIELD_ROWS,REFERENCE,makePrecheck} from './preinspection.mjs';
import {designRevision,designSnapshot} from './design-state.mjs';
import {currentElectricalResult} from './electrical-plan.mjs';
export function mountPreinspection(root){
 const box=document.createElement('section');box.id='preinspectionWorkshop';
 box.innerHTML='<h2>8. 사용전검사 사전검토 · 전 직원 공동 확인</h2><p>회의 설계검토 초안입니다. 현장 실측 및 공식 검사 합격을 의미하지 않습니다. 근거 없는 완료·접지방식 자동 지정 금지.</p>';
 const make=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
 const reviewer=document.createElement('input');reviewer.placeholder='전기 검토 담당자 (시험용 기재)';
 const ground=document.createElement('select');for(const x of ['','TN-S','TN-C-S','TN-C','TT','IT','other'])ground.add(new Option(x||'접지방식 미확정',x));
 const note=document.createElement('textarea');note.placeholder='접지방식 선정 근거 · 접지극/모선 위치 · 설계 도면 번호';
 for(const [label,node] of [['검토자',reviewer],['계통 접지방식',ground],['접지 위치 및 근거',note]]){const l=make('label',label);l.append(node);box.append(l);}
 const controls=new Map();
 for(const [id,title,required] of DESIGN_ROWS){const section=document.createElement('details'),summary=make('summary',title),select=document.createElement('select'),evidence=document.createElement('textarea');for(const [v,label] of [['pending','미검토'],['reviewed','회의 검토 기록'],['issue','보완 필요'],['not-applicable','해당 없음 (근거 필요)']])select.add(new Option(label,v));evidence.placeholder='도면 번호 · 기준 · 계산 · 검토 근거';section.append(summary,make('p',required),select,evidence);box.append(section);controls.set(id,{select,evidence,summary,title});}
 const field=document.createElement('details');field.append(make('summary','시공 후 현장시험·공식 검사 (회의에서 완료 처리 불가)'));for(const [,title,required] of FIELD_ROWS)field.append(make('p','현장 확인 대기 · '+title+' — '+required));box.append(field);
 const result=make('p',''),save=make('button','회의 사전검토 JSON 저장');save.type='button';box.append(result,save);
 const refs=make('p','검사·KEC 적용 근거: ');for(const [title,url] of [['고시',REFERENCE.notice],['KEC 개정',REFERENCE.kec],['접지 질의',REFERENCE.kecGround],['사용전검사 신청',REFERENCE.application]]){const a=make('a',title+' ');a.href=url;a.target='_blank';a.rel='noopener';refs.append(a);}box.append(refs);
 let bound=designRevision(),basis=null;
 function invalidate(){bound=designRevision();basis=null;reviewer.value='';ground.value='';note.value='';for(const c of controls.values()){c.select.value='pending';c.evidence.value='';}render();}
 function get(){if(!designSnapshot()?.panels?.length)throw Error('모듈 배치를 먼저 생성하세요.');if(bound!==designRevision())throw Error('배치 개정 변경 · 다시 검토');return makePrecheck({revision:bound,plan:currentElectricalResult(bound),reviewer:reviewer.value,groundSystem:ground.value,groundNote:note.value,items:Object.fromEntries([...controls].map(([k,c])=>[k,{status:c.select.value,evidence:c.evidence.value}]))});}
 function render(){try{const p=get();for(const r of p.designRows){const c=controls.get(r.id);c.summary.textContent=c.title+' · '+({pending:'미검토',reviewed:'검토 기록',issue:'보완', 'not-applicable':'해당 없음'})[r.status];}result.textContent=p.meetingReviewReady?'회의 검토 기록 준비 · 현장시험/공식 검사 대기':'보완 항목 '+p.blockers.length+'개 · '+p.blockers.join(' / ');save.disabled=false;}catch(e){result.textContent=e.message;save.disabled=true;}}
 box.addEventListener('input',render);
 save.onclick=()=>{try{const p=get();const u=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='사용전검사_회의검토초안_R'+p.revision+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);}catch(e){result.textContent=e.message;}};
 window.addEventListener('solar-layout',invalidate);
 window.addEventListener('electrical-overlay',()=>{const p=currentElectricalResult(designRevision()),key=p?JSON.stringify([p.settings,p.strings,p.checks]):null;if(key!==basis){basis=key;for(const id of ['module','temperature','array','shock','cables','protection','grid']){const c=controls.get(id);c.select.value='pending';c.evidence.value='';}}render();});
 root.append(box);render();
}
