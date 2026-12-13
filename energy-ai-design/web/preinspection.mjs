// Internal review checklist, not a complete statutory inspection checklist.
export const DESIGN_ROWS=[["module","모듈·인버터 명판 및 인증/제조사 자료","모델, 정격, KS 코드, 사양서 개정"],["temperature","저온 Voc·고온/저온 Vmp","최저/최고 셀 온도, 온도계수, 공차, DC 및 MPPT 한도"],["array","스트링 및 MPPT 구성","회로·극성·전압·전류·입력단 한도·부하 편차"],["earthing","계통 접지방식","TN-S/TN-C-S/TN-C/TT/IT 중 현장 적용 근거, 한전·설계 조건"],["bonding","접지극·접지모선·PE·등전위본딩","위치, 경로, 재질, 단면적 산정, 모듈 프레임·구조물·외함"],["shock","감전보호 및 자동전원차단","계통 방식별 보호조건·차단시간·계산 근거"],["cables","DC·AC 전선 규격·경로","허용전류, 보정, 전압강하, 기계적 보호, 내환경·커넥터"],["protection","차단기·퓨즈·SPD 등 보호기기","정격, DC/AC 적합성, 차단용량·보호협조, 설치 위치"],["grid","계통연계·인버터 보호","연계전압, 변압기·계량·차단·보호설정 및 적용 기준"],["structure","구조·설치 안전 및 방수","지지물 구조검토, 고정, 배수, 접근·유지관리"],["documents","검사 서류 및 적용 기준","신고도면, 시험성적서, 기술계산서, 검사기관 요구사항"]];
export const FIELD_ROWS=[["earth-test","접지저항·보호도체 연속성","실측값, 측정점, 계측기, 방법, 판정 기준 및 성적서"],["insulation","절연저항 및 필요한 절연 시험","회로별 실측값·시험조건·성적서"],["polarity","DC 극성·스트링 전압/전류","실측·설계 대비, 계측조건, 결과"],["installed","설치 상태·명판·배선·접합","준공 도면 대조, 사진, 단자/보호기기/접지"],["functional","보호장치·계통연계 기능 시험","해당 시험 결과와 설정 근거"],["inspection","공식 사용전검사 결과","검사기관 결과·지적사항·보완 및 필증"]];
export const REFERENCE={notice:'https://www.law.go.kr/admRulLsInfoP.do?admRulSeq=2100000267860',kec:'https://kec.kea.kr/sub_tech/regulation_all.php?b_name=report2&key=2025&keyfield=&mode=view&number=2453&page=1',kecGround:'https://kec.kea.kr/sub_coun/qna.php?b_name=qna&mode=view&number=9816&page=',application:'https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=14500000135&HighCtgCD=A03006'};
const str=x=>typeof x==='string'?x.trim():'';
export function makePrecheck({revision,plan,items={},groundSystem='',groundNote='',reviewer=''}={}){
 if(!Number.isSafeInteger(revision)||revision<1)throw Error('배치 개정을 먼저 확인하세요.');
 if(!['','TN-S','TN-C-S','TN-C','TT','IT','other'].includes(groundSystem))throw Error('접지계통 값 확인');
 const rows=DESIGN_ROWS.map(([id,title,required])=>{
  const x=items[id]||{},evidence=str(x.evidence),status=['reviewed','issue','not-applicable'].includes(x.status)?x.status:'pending';
  const valid=status==='reviewed'||status==='not-applicable'?!!evidence&&!!str(reviewer):true;
  const groundMissing=id==='earthing'&&status==='reviewed'&&(!groundSystem||!str(groundNote));
  return {id,title,required,status:!valid||groundMissing?'pending':status,evidence};
 });
 const current=plan&&plan.designRevision===revision;
 const blockers=[];
 if(!current)blockers.push('현재 배치의 전기 검토 결과 없음');
 else if(plan.status!=='preliminary-pass')blockers.push('전기 검토 결과: '+plan.status);
 for(const row of rows)if(!['reviewed','not-applicable'].includes(row.status))blockers.push(row.title+' 미결');
 // Core electrical/ground items cannot be waived by the generic UI.
 for(const row of rows.filter(x=>['temperature','array','earthing','bonding','shock','cables','protection'].includes(x.id)&&x.status==='not-applicable'))blockers.push(row.title+' 적용 제외 근거 별도 검토');
 return {schema:'energy-preinspection-draft/1',revision,reviewer:str(reviewer),groundSystem,groundNote:str(groundNote),designRows:rows,fieldRows:FIELD_ROWS.map(([id,title,required])=>({id,title,required,status:'field-pending'})),blockers,meetingReviewReady:!blockers.length,officialInspection:'not-assessed',source:REFERENCE};
}
