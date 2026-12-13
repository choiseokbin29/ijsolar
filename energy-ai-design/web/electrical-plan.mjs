// Preliminary electrical sizing only; no protection coordination or regulatory certification.
export const electricalDefaults={target:17,seriesMode:'auto',expectedStrings:'',maxStringImp:'',maxMpptDeltaV:'',deltaReference:'',parallel:1,inverters:1,mppts:2,moduleModel:'',moduleSource:'',watts:'',voc:'',vmp:'',isc:'',imp:'',betaVoc:'',betaVmp:'',cold:'',hot:'',currentFactor:'',inverterModel:'',inverterSource:'',acKw:'',maxDc:'',mpptMin:'',mpptMax:'',maxImp:'',maxIsc:'',stringIsc:'',acVoltage:'',pf:'',acMax:'',breaker:'',mainBreaker:'',poles:'',cable:'',dcCableSize:6,dcPositiveLength:'',dcNegativeLength:'',mpptProjectIscLimit:60,moduleMaxSeriesFuse:'',stringFuseRating:'',fuseReference:'',earthing:''};
const numeric=['target','expectedStrings','maxStringImp','maxMpptDeltaV','parallel','inverters','mppts','watts','voc','vmp','isc','imp','betaVoc','betaVmp','cold','hot','currentFactor','acKw','maxDc','mpptMin','mpptMax','maxImp','maxIsc','stringIsc','acVoltage','pf','acMax','breaker','mainBreaker','dcCableSize','dcPositiveLength','dcNegativeLength','mpptProjectIscLimit','moduleMaxSeriesFuse','stringFuseRating'];
export function electricalSettings(raw={}){const s={...electricalDefaults,...raw};for(const k of numeric){if(s[k]===''||s[k]===null||s[k]===undefined){s[k]=null;continue;}s[k]=Number(s[k]);if(!Number.isFinite(s[k]))throw Error(k+' 값이 숫자가 아닙니다.');}for(const k of ['target','parallel','inverters','mppts'])if(!Number.isInteger(s[k])||s[k]<1||s[k]>100)throw Error(k+'는 1~100 정수입니다.');for(const k of numeric.filter(k=>!['target','parallel','inverters','mppts','betaVoc','betaVmp','cold','hot'].includes(k)))if(s[k]!==null&&s[k]<=0)throw Error(k+'는 양수여야 합니다.');if(!['auto','exact'].includes(s.seriesMode))throw Error('직렬 구성 방식을 확인하세요.');if(s.expectedStrings!==null&&(!Number.isSafeInteger(s.expectedStrings)||s.expectedStrings>10000))throw Error('희망 회로 수는 1~10000 정수입니다.');if(s.pf!==null&&s.pf>1)throw Error('역률은 0 초과 1 이하입니다.');if(s.currentFactor!==null&&s.currentFactor<1)throw Error('전류 보정계수는 1 이상입니다.');if(s.cold!==null&&s.hot!==null&&s.cold>=s.hot)throw Error('최저 셀 온도는 최고보다 낮아야 합니다.');for(const k of ['betaVoc','betaVmp'])if(s[k]!==null&&(s[k]>0||s[k]<-2))throw Error('온도계수는 %/℃ 단위의 -2~0 값입니다.');if(s.mpptMin!==null&&s.mpptMax!==null&&s.mpptMin>=s.mpptMax)throw Error('MPPT 전압 범위를 확인하세요.');if(s.voc!==null&&s.vmp!==null&&s.vmp>=s.voc)throw Error('Vmp는 Voc보다 낮아야 합니다.');if(s.isc!==null&&s.imp!==null&&s.imp>s.isc)throw Error('Imp는 Isc 이하여야 합니다.');return s;}
const norm=p=>{const a=p.points3[0],b=p.points3[1],c=p.points3[2],u=b.map((v,i)=>v-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],d=Math.hypot(...n);return n.map(x=>Math.round(x/d*10000)/10000).join('/');};
export function electricalPanels(r){
 if(!r?.panels?.length)throw Error('패널 배치를 먼저 생성하세요.');
 return r.panels.map((panel,index)=>{
  const zone=panel.zone??0;
  const watts=r.mixed?r.zones[zone].kw*1000/r.zones[zone].panels:(r.watts??r.kw*1000/r.panels.length);
  const points=panel.points3;
  let center,direction,groupZone=zone;
  if(Array.isArray(points)&&points.length>=3&&points.every(point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite))){
   center=points[0].map((_,j)=>points.reduce((sum,point)=>sum+point[j],0)/points.length);
   direction=norm(panel);
  }else if(!points&&[panel.x,panel.y,panel.w,panel.h].every(Number.isFinite)&&panel.w>0&&panel.h>0){
   center=[panel.x+panel.w/2,panel.y+panel.h/2];
   direction='2d';
   groupZone=String(panel.parcel??zone);
  }else throw Error('패널 '+(index+1)+'의 배치 좌표를 확인하세요.');
  return {id:'PV'+String(index+1).padStart(4,'0'),index,zone:zone+1,tier:panel.tier,watts,group:[groupZone,direction,watts.toFixed(3)].join('|'),center};
 });
}
const temp=(v,b,t)=>v===null||b===null||t===null?null:v*(1+b/100*(t-25));
export function electricalPlan(r,raw={}){const s=electricalSettings(raw),panels=electricalPanels(r),checks=[],strings=[],unassigned=[],groups=new Map();
const check=(id,actual,limit,op='<=' )=>{checks.push({id,actual,limit,status:actual===null||limit===null?'unknown':(op==='<='?actual<=limit+1e-8:actual>=limit-1e-8)?'pass':'fail',op});};
const coldVoc=temp(s.voc,s.betaVoc,s.cold),coldVmp=temp(s.vmp,s.betaVmp,s.cold),hotVmp=temp(s.vmp,s.betaVmp,s.hot),factor=s.currentFactor;
for(const [label,v]of [['저온 Voc',coldVoc],['저온 Vmp',coldVmp],['고온 Vmp',hotVmp]])if(v!==null&&v<=0)throw Error(label+' 계산값이 0 이하입니다. 온도계수·온도를 확인하세요.');
let min=1,max=s.target;
if(hotVmp!==null&&s.mpptMin!==null)min=Math.max(min,Math.ceil(s.mpptMin/hotVmp));
if(coldVoc!==null&&s.maxDc!==null)max=Math.min(max,Math.floor(s.maxDc/coldVoc));
if(coldVmp!==null&&s.mpptMax!==null)max=Math.min(max,Math.floor(s.mpptMax/coldVmp));
for(const p of panels){if(!groups.has(p.group))groups.set(p.group,[]);groups.get(p.group).push(p);}
if(s.seriesMode==='exact'){check('지정 직렬 수 / 허용 최대 직렬',s.target,max);check('지정 직렬 수 / 허용 최소 직렬',s.target,min,'>=');}
for(const list of groups.values()){list.sort((a,b)=>(a.tier??0)-(b.tier??0)||a.center[1]-b.center[1]||a.center[0]-b.center[0]);const exact=s.seriesMode==='exact';let n=exact?(s.target>=min&&s.target<=max?Math.floor(list.length/s.target):0):(max>=min?Math.ceil(list.length/max):0);if(!exact)while(n&&n<=list.length&&Math.floor(list.length/n)<min)n=0;if(!n){unassigned.push(...list.map(p=>p.id));continue;}const base=exact?s.target:Math.floor(list.length/n),extra=exact?0:list.length%n;if(exact)unassigned.push(...list.slice(n*s.target).map(p=>p.id));let pos=0;for(let i=0;i<n;i++){const count=base+(i<extra?1:0),part=list.slice(pos,pos+count);pos+=count;const st={id:'S'+(strings.length+1),zone:part[0].zone,group:part[0].group,series:count,panelIds:part.map(p=>p.id),dcKw:part.reduce((v,p)=>v+p.watts,0)/1000,coldVoc:coldVoc===null?null:coldVoc*count,coldVmp:coldVmp===null?null:coldVmp*count,hotVmp:hotVmp===null?null:hotVmp*count,imp:s.imp,designIsc:s.isc===null||factor===null?null:s.isc*factor,inverter:null,mppt:null};strings.push(st);check(st.id+' 저온 Voc / 최대 DC V',st.coldVoc,s.maxDc);check(st.id+' 고온 Vmp / MPPT 최소 V',st.hotVmp,s.mpptMin,'>=');check(st.id+' 저온 Vmp / MPPT 최대 V',st.coldVmp,s.mpptMax);check(st.id+' 보정 Isc / 입력 커넥터 A',st.designIsc,s.stringIsc);if(s.seriesMode==='exact'||s.maxStringImp!==null)check(st.id+' 운전전류 / 개별 입력 커넥터 A',st.imp,s.maxStringImp);}}
const mpptIscLimit=[s.maxIsc,s.mpptProjectIscLimit].filter(value=>value!==null);
const effectiveMpptIsc=mpptIscLimit.length?Math.min(...mpptIscLimit):null;
const tracks=[];for(let inv=1;inv<=s.inverters;inv++)for(let m=1;m<=s.mppts;m++)tracks.push({inverter:inv,mppt:m,strings:[],group:null,series:null,imp:0,designIsc:0});
for(const st of strings){const t=tracks.find(t=>t.strings.length&&t.group===st.group&&t.series===st.series&&t.strings.length<s.parallel&&(s.maxImp===null||s.imp===null||(t.strings.length+1)*s.imp<=s.maxImp+1e-8)&&(effectiveMpptIsc===null||st.designIsc===null||(t.strings.length+1)*st.designIsc<=effectiveMpptIsc+1e-8))||tracks.find(t=>!t.strings.length);if(!t){unassigned.push(...st.panelIds);continue;}t.group=st.group;t.series=st.series;t.strings.push(st.id);st.inverter=t.inverter;st.mppt=t.mppt;t.imp=s.imp===null?null:t.strings.length*s.imp;t.designIsc=st.designIsc===null?null:t.strings.length*st.designIsc;}
for(const t of tracks.filter(t=>t.strings.length)){check('INV'+t.inverter+' MPPT'+t.mppt+' 운전전류 A',t.imp,s.maxImp);check('INV'+t.inverter+' MPPT'+t.mppt+' 제조사 단락전류 한도 A',t.designIsc,s.maxIsc);
 if(s.mpptProjectIscLimit!==null)check('INV'+t.inverter+' MPPT'+t.mppt+' 프로젝트 보정 Isc 상한 A',t.designIsc,s.mpptProjectIscLimit);}
const assigned=strings.filter(x=>x.inverter!==null),usedInverters=[...new Set(assigned.map(x=>x.inverter))],dcKw=panels.reduce((n,p)=>n+p.watts,0)/1000,acKw=s.acKw===null?null:s.acKw*s.inverters,acCurrent=s.acKw===null||s.acVoltage===null||s.pf===null?null:s.acKw*1000/(Math.sqrt(3)*s.acVoltage*s.pf);
if(s.expectedStrings!==null){check('지정 회로 수 / 실제 접속 회로 수 (최대)',assigned.length,s.expectedStrings);check('지정 회로 수 / 실제 접속 회로 수 (최소)',assigned.length,s.expectedStrings,'>=');}
const balance=usedInverters.map(inv=>{
 const used=tracks.filter(t=>t.inverter===inv&&t.strings.length);
 const rows=used.map(t=>({mppt:t.mppt,series:t.series,strings:t.strings.length,vmp:s.vmp===null?null:t.series*s.vmp,imp:t.imp,designIsc:t.designIsc,dcKw:assigned.filter(st=>st.inverter===inv&&st.mppt===t.mppt).reduce((n,st)=>n+st.dcKw,0)}));
 const voltages=rows.map(t=>t.vmp),powers=rows.map(t=>t.dcKw);
 const spread=rows.length<2?null:voltages.some(v=>v===null)?null:Math.max(...voltages)-Math.min(...voltages);
 const limit=typeof s.deltaReference==='string'&&s.deltaReference.trim()?s.maxMpptDeltaV:null;
 const status=rows.length<2?'not-applicable':spread===null||limit===null?'unknown':spread<=limit+1e-8?'pass':'fail';
 if(rows.length>=2&&(s.seriesMode==='exact'||s.maxMpptDeltaV!==null))check('INV'+inv+' 활성 MPPT 간 STC Vmp 차이 / 문서 기준 V',spread,limit);
 return {inverter:inv,rows,usedMppts:rows.length,totalMppts:s.mppts,stcVmpSpread:spread,maxMpptDeltaV:limit,deltaReference:s.deltaReference,status,powerSpreadKw:Math.max(...powers)-Math.min(...powers)};
});
check('3상 인버터 정격 출력 계산전류 / 최대출력 A',acCurrent,s.acMax);check('분기 차단기 정격 / 명판 최대전류 A',s.breaker,s.acMax,'>=');check('주 차단기 정격 / 전체 명판 최대전류 A',s.mainBreaker,s.acMax===null?null:s.acMax*s.inverters,'>=');
const missing=['moduleModel','moduleSource','watts','voc','vmp','isc','imp','betaVoc','betaVmp','cold','hot','currentFactor','inverterModel','inverterSource','acKw','maxDc','mpptMin','mpptMax','maxImp','maxIsc','stringIsc','acVoltage','pf','acMax','breaker','mainBreaker','poles','cable','earthing'].filter(k=>s[k]===null||s[k]==='');
check('모든 패널의 명판 W 일치',s.watts===null?null:panels.every(p=>Math.abs(p.watts-s.watts)<.1)?1:0,1,'>=');
if(unassigned.length)checks.push({id:'미결선 패널',actual:unassigned.length,limit:0,status:'fail',op:'<='});
if(s.stringFuseRating!==null)check('스트링 퓨즈 정격 / 모듈 최대 직렬 퓨즈 정격 A',s.stringFuseRating,s.moduleMaxSeriesFuse);
const errors=checks.filter(x=>x.status==='fail').length,status=errors?'fail':missing.length||checks.some(x=>x.status==='unknown')?'incomplete':'preliminary-pass';
const panelCenters=new Map(panels.map(panel=>[panel.id,panel.center]));
const reference=panels.reduce(([x,y],{center})=>[Math.min(x,center[0]),Math.min(y,center[1])],[Infinity,Infinity]);
const estimate=panelId=>{
 const [x,y]=panelCenters.get(panelId);
 return Math.ceil(Math.abs(x-reference[0])+Math.abs(y-reference[1]));
};
const dcCableSchedule=strings.map(st=>{
 const positiveEstimateM=st.inverter===null?null:estimate(st.panelIds[0]);
 const negativeEstimateM=st.inverter===null?null:estimate(st.panelIds.at(-1));
 const positiveM=s.dcPositiveLength??positiveEstimateM;
 const negativeM=s.dcNegativeLength??negativeEstimateM;
 return {
  stringId:st.id,inverter:st.inverter,mppt:st.mppt,sizeMm2:s.dcCableSize,
  positiveM,negativeM,positiveEstimateM,negativeEstimateM,
  positiveSource:s.dcPositiveLength!==null?'입력':positiveEstimateM===null?'미확정':'개략',
  negativeSource:s.dcNegativeLength!==null?'입력':negativeEstimateM===null?'미확정':'개략',
  totalM:positiveM===null||negativeM===null?null:positiveM+negativeM
 };
});
return {schema:'energy-electrical-plan/1',balance,dcCableSchedule,designRevision:r.designRevision??null,settings:s,status,cableEstimate:{method:'배치 하단 모서리 가정 · 수평 직각 경로',reference},panels,strings,mppts:tracks.filter(t=>t.strings.length),unassigned,checks,missing,summary:{panels:panels.length,assigned:assigned.reduce((n,x)=>n+x.series,0),unassigned:unassigned.length,strings:strings.length,assignedStrings:assigned.length,dcKw,acKw,dcAcRatio:acKw===null?null:dcKw/acKw,installedInverters:s.inverters,usedInverters:usedInverters.length,acCurrentPerInverter:acCurrent,minimumSeries:min,maximumSeries:max},scope:'간이 전압·전류 및 수량 대조. 3상 AC 가정. 자동 모드는 직렬 목표를 상한으로 균등 분할하고 지정 모드는 입력 직렬 수를 유지하며 미결선·회로 수 불일치를 검출합니다. MPPT 간 STC Vmp 비교는 제조사 적용 근거를 입력해야 판정하며 실제 운전 균형이나 전체 전력 한도 검증을 대체하지 않습니다. 같은 구역·방향·W·직렬 수만 동일 MPPT 병렬 연결. 동일 W의 다른 모델은 구분 불가하므로 같은 모델임을 별도 확인. 저온 Voc·저/고온 Vmp 선형 온도계수 적용, Isc 입력 보정계수 적용. 온도·일사 범위 외 I-V 곡선, 기동·정격 MPPT 출력 범위, 인버터 전체 DC 전류/전력 제한, 역전류·퓨즈·SPD·RCD·절연·차단용량·전선 허용전류·전압강하·KEC·계통연계 검증 제외. 패널 번호 순서는 배선 시공 경로/길이 아님. 차단기 정격 비교는 선정 승인 아님.'};}
const esc=v=>String(v??'미입력').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function electricalSvg(p){
 const rows=Math.max(1,p.mppts.length),h=220+rows*75,s=p.settings;
 const line=(x,y,a,b,dash='')=>`<path d="M${x} ${y}H${a}V${b}" fill="none" stroke="#245f52" ${dash}/>`;
 const tracks=p.mppts.map((t,i)=>({...t,y:95+i*75}));
 const inverters=[...new Set(tracks.map(t=>t.inverter))].map(id=>{const list=tracks.filter(t=>t.inverter===id);return {id,y:(list[0].y+list.at(-1).y)/2,top:list[0].y-25,height:list.at(-1).y-list[0].y+50};});
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="${h}" viewBox="0 0 1400 ${h}"><rect width="1400" height="${h}" fill="white"/><g font-family="sans-serif" font-size="12"><text x="20" y="25" font-size="19">7. 전기 단선 구성 · ${esc(p.status)} · ${p.summary.dcKw.toFixed(2)} kW DC</text><text x="20" y="48">개략 검토용 / 미결선 ${p.unassigned.length}장 / DC 차단·퓨즈·SPD 및 AC 보호기기는 별도 설계 필요</text>${tracks.map(t=>`<rect x="20" y="${t.y-25}" width="300" height="50" fill="#eef5f2" stroke="#245f52"/><text x="30" y="${t.y-5}">${esc(t.strings.join(', '))} / 각 ${t.series}직렬 × ${t.strings.length}병렬</text><text x="30" y="${t.y+15}">Imp ${t.imp??'?'} A / 보정 Isc ${t.designIsc??'?'} A</text>${line(320,t.y,350,t.y)}<rect x="350" y="${t.y-25}" width="160" height="50" fill="none" stroke="#245f52"/><text x="360" y="${t.y}">INV${t.inverter} MPPT${t.mppt}</text>${line(510,t.y,560,t.y)}`).join('')}${inverters.map(t=>`<rect x="560" y="${t.top}" width="200" height="${t.height}" fill="#eef5f2" stroke="#245f52"/><text x="570" y="${t.y-5}">INV${t.id} DC → AC</text><text x="570" y="${t.y+15}">${esc(s.inverterModel)} / ${esc(s.acKw)}kW</text>${line(760,t.y,800,t.y)}<rect x="800" y="${t.y-25}" width="200" height="50" fill="none" stroke="#245f52"/><text x="810" y="${t.y}">분기 ${esc(s.breaker)}A ${esc(s.poles)}</text>${line(1000,t.y,1040,95)}<path d="M660 ${t.top+t.height}V${h-65}" stroke="#9b7d00" stroke-dasharray="6 4"/>`).join('')}<rect x="1080" y="70" width="300" height="75" fill="#eef5f2" stroke="#245f52"/><text x="1090" y="90">AC모선 → 주차단 ${esc(s.mainBreaker)}A</text><text x="1090" y="110">계량기 → 계통 (검토 필요)</text><text x="1090" y="130">3상 ${esc(s.acVoltage)}V / ${esc(s.poles)}</text>${inverters.length?line(1040,95,1080,95):''}<path d="M20 ${h-65}H1380" stroke="#9b7d00" stroke-dasharray="6 4"/><text x="20" y="${h-75}">별도 PE: 패널·구조물·인버터 외함 → 접지모선 → 접지극 (차단기를 통과하지 않음)</text><text x="20" y="${h-40}">전선: ${esc(s.cable)} / 접지: ${esc(s.earthing)} / 상·N·PE 상세 및 기기 보호협조는 별도 확인</text><text x="20" y="${h-18}">예비 수량: 인버터 ${p.summary.installedInverters}대, 결선 사용 ${p.summary.usedInverters}대. 미사용 인버터는 결선도에서 제외. 같은 INV 번호는 동일 인버터.</text></g></svg>`;
}
export function electricalCsv(p){const q=v=>'"'+String(v??'').replaceAll('"','""')+'"';return '\uFEFF'+[['string','zone','series','inverter','mppt','dc_kw','cold_voc_v','hot_vmp_v','panel_ids'],...p.strings.map(s=>[s.id,s.zone,s.series,s.inverter,s.mppt,s.dcKw,s.coldVoc,s.hotVmp,s.panelIds.join(' ')])].map(row=>row.map(q).join(',')).join('\n');}
export function electricalCableCsv(plan){
 const headers=['스트링','인버터','MPPT','DC 규격 (mm²)','+ 편도 (m)','− 편도 (m)','합계 (m)','+ 근거','− 근거'];
 const rows=plan.dcCableSchedule.map(row=>[row.stringId,row.inverter,row.mppt,row.sizeMm2,row.positiveM,row.negativeM,row.totalM,row.positiveSource,row.negativeSource]);
 return '\uFEFF'+[headers,...rows].map(row=>row.map(value=>'"'+String(value??'미확정').replaceAll('"','""')+'"').join(',')).join('\n');
}
let current=null;export function publishElectricalResult(p){current=p?structuredClone(p):null;}export function currentElectricalResult(rev){return current&&current.designRevision===rev?structuredClone(current):null;}
