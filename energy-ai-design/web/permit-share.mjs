import {openSharedLogin} from './shared-login-panel.mjs';
import {currentProject,projectRestoring} from './pv-design.mjs?v=api-first1';
import {designSnapshot,designRevision} from './design-state.mjs';
import {encodePdf,reportPdf} from './report-pdf.mjs';
import {permitPayload} from './permit-payload.mjs';
import {SHARED_URL,SHARED_KEY} from './solar-five-models/shared-config.mjs';
import {restoreProject} from './pv-design.mjs?v=api-first1';
import {createReportStore} from './shared-report-store.mjs';
const panel=document.createElement('section');panel.id='permitShare';panel.innerHTML='<h2>공용 저장소 · 설계와 백업</h2><p>현재 설계·PDF·지도와 백업 파일을 비공개 서버에 보관합니다. 다른 기기와 태행서에서도 같은 공용 계정으로 불러옵니다.</p><button id="permitSharedLogin" type="button">공용 계정 로그인·등록</button> <button id="permitShareSave" type="button">현재 설계를 공용 저장소에 저장</button> <button id="permitBackupSave" type="button">백업 ZIP·JSON 보관</button> <button id="permitSharedRefresh" type="button">서버 저장 목록</button><input id="permitBackupFile" type="file" accept=".zip,.json,application/zip,application/json" hidden><p id="permitShareStatus" role="status" aria-live="polite"></p><div id="permitSharedList"></div><a href="https://taehaengseo.vercel.app/?shared=1" target="_blank" rel="noopener">태행서에서 불러오기 →</a>';
const planner=document.getElementById('structurePlanner');if(planner)planner.before(panel);else document.querySelector('main').prepend(panel);
const button=panel.querySelector('#permitShareSave'),status=panel.querySelector('[role=status]');let job=null,lastProposal=null;
async function session(){let auth;try{auth=JSON.parse(sessionStorage.getItem('energy-shared-auth')||'null')}catch{}if(!auth?.access_token){openSharedLogin(panel,status);throw Error('공용 자료방의 기존 계정으로 로그인한 뒤 저장하세요. 태행서에서도 같은 계정을 사용합니다.');}if(auth.expires_at<Date.now()/1000+60){const r=await fetch(SHARED_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:SHARED_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:auth.refresh_token})});const data=await r.json();if(!r.ok)throw Error('로그인이 만료됐습니다. 공용 자료방에 다시 로그인하세요.');auth={...data,expires_at:Date.now()/1000+data.expires_in};sessionStorage.setItem('energy-shared-auth',JSON.stringify(auth));window.dispatchEvent(new Event('energy-shared-session'));}const r=await fetch(SHARED_URL+'/auth/v1/user',{headers:{apikey:SHARED_KEY,Authorization:'Bearer '+auth.access_token},cache:'no-store'});if(!r.ok)throw Error('공용 자료방에 다시 로그인하세요.');return {...auth,user:await r.json()};}
const fromData=async value=>{if(!/^data:image\/(png|jpeg|webp);base64,/.test(value||''))return null;return (await fetch(value)).blob()};
function maps(){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('지도 이미지 준비 시간이 초과됐습니다.')),20000);window.dispatchEvent(new CustomEvent('shared-report-maps',{detail:{resolve:x=>{clearTimeout(timer);resolve(x)},reject:e=>{clearTimeout(timer);reject(e)}}}));})}
async function sourcePdf(payload,map){const doc=document.createElement('main');const add=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;doc.append(e)};add('h2','태양광 설계 · 행정서류 연계 참고자료');if(payload.provenance.test_data)add('p','작동시험용 가상자료 · 실제 사업자료 아님');add('p','설치주소: '+(payload.fields.address||'미확인'));add('p','모듈 수량: '+payload.fields.count+'장');add('p','패널: '+(payload.fields.watts||'미확인')+'W / '+(payload.fields.width||'미확인')+' × '+(payload.fields.length||'미확인')+'mm');add('p','경사: '+(payload.fields.tilt??'미확인')+'° / 좌표계: '+(payload.site.crs||'미확인'));add('p','도면상 필지 면적: '+(payload.fields.area||'미확인')+'㎡ · 공적 장부 면적 별도 확인');add('p','조회일: '+(payload.queriedAt||'미확인')+' / 출처: '+(payload.source||'미확인'));if(map){const img=document.createElement('img');img.src=map;img.alt='현재 설계 지도·배치도';img.setAttribute('data-report-map','');doc.append(img)}add('p','본 자료는 설계 입력 및 경계 좌표의 참고자료입니다. 현장 실측·구조 및 전기 검토·행정 제출 적합성을 대신하지 않습니다.');return reportPdf(doc)}
const store=createReportStore({url:SHARED_URL,key:SHARED_KEY,getSession:session});
const el=id=>panel.querySelector('#'+id);
el('permitSharedLogin').onclick=()=>openSharedLogin(panel,status);
async function save(proposal=null){if(job){status.textContent='저장 중입니다. 완료 후 다시 시도하세요.';return;}job={};button.disabled=true;try{
 if(projectRestoring())throw Error('건물선 편집·보정을 완료한 뒤 저장하세요.');
 await session();const layout=proposal?.layout||designSnapshot(),revision=layout?.designRevision,project=proposal?.project||currentProject(),payload=permitPayload(project,layout,{address:proposal?.address});
 status.textContent='현재 설계 PDF·지도·JSON 준비 중…';let mapResult=proposal?.maps,mapWarning='';if(!mapResult)try{mapResult=await maps()}catch(e){mapWarning=e.message}
 const imageUrl=mapResult?.work||mapResult?.satellite||'',mapBlob=await fromData(imageUrl),pdf=proposal?.pdf||await sourcePdf(payload,imageUrl);
 if(revision!==designRevision())throw Error('준비 중 설계가 변경됐습니다. 현재 설계로 다시 저장하세요.');
 payload.provenance={...payload.provenance,map_status:mapBlob?'attached':mapWarning||'이미지 없음'};
 const entries=[{name:'source.json',kind:'json',blob:new Blob([JSON.stringify(payload)],{type:'application/json'})},{name:'project.json',kind:'json',blob:new Blob([JSON.stringify(project)],{type:'application/json'})},{name:'report.pdf',kind:'pdf',blob:pdf}];if(mapBlob)entries.push({name:'map.'+(mapBlob.type==='image/png'?'png':mapBlob.type==='image/webp'?'webp':'jpg'),kind:'map',blob:mapBlob});
 const saved=await store.save({title:(payload.fields.address||'태양광')+' · 설계보고서',address:payload.fields.address||'',payload,entries,onProgress:t=>status.textContent=t});
 status.textContent='서버 저장·무결성 확인 완료 · '+saved.id+' · '+entries.length+'개 첨부'+(revision!==designRevision()?' · 저장 중 변경 전 설계':'')+' · 태행서에서 같은 계정으로 불러오세요.';
 }catch(e){status.textContent=e.message;}finally{job=null;button.disabled=false;}}
button.onclick=()=>save(lastProposal?.layout?.designRevision===designRevision()?lastProposal:null);
el('permitBackupSave').onclick=()=>el('permitBackupFile').click();
el('permitBackupFile').onchange=async()=>{const file=el('permitBackupFile').files[0];if(!file)return;if(job){status.textContent='저장 중입니다. 완료 후 다시 선택하세요.';return;}job={};el('permitBackupSave').disabled=true;try{if(!/\.(zip|json)$/i.test(file.name))throw Error('ZIP 또는 JSON 파일을 선택하세요.');const blob=new Blob([file],{type:/\.zip$/i.test(file.name)?'application/zip':'application/json'}),name=/\.zip$/i.test(file.name)?'backup.zip':'backup.json',payload={schema_version:'energy-backup/1',backup:{name:file.name,size:file.size},provenance:{backup:true}};const report=await store.save({title:'백업 · '+file.name,payload,entries:[{name,kind:'attachment',blob}],onProgress:t=>status.textContent=t});status.textContent='백업 서버 보관·무결성 확인 완료 · '+report.id;}catch(e){status.textContent=e.message;}finally{job=null;el('permitBackupSave').disabled=false;el('permitBackupFile').value='';}};
function download(name,blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
el('permitSharedRefresh').onclick=async()=>{const list=el('permitSharedList');list.replaceChildren();try{const rows=await store.list();for(const row of rows){const section=document.createElement('details'),summary=document.createElement('summary'),count=row.report_files?.[0]?.count||0,complete=Number.isInteger(row.provenance?.expected_file_count)&&count===row.provenance.expected_file_count;summary.textContent=row.title+' · '+new Date(row.created_at).toLocaleString('ko-KR')+(complete?'':' · 저장 미완료');section.append(summary);list.append(section);if(!complete)continue;const open=document.createElement('button');open.type='button';open.textContent='첨부 확인·다운로드';section.append(open);open.onclick=async()=>{open.disabled=true;try{const {report,files}=await store.load(row.id);for(const file of files){const b=document.createElement('button');b.type='button';b.textContent=file.object_path.split('/').at(-1)+' 다운로드';b.onclick=async()=>{try{download(report.payload.backup?.name||file.object_path.split('/').at(-1),await store.download(report,file));status.textContent='다운로드·무결성 확인 완료';}catch(e){status.textContent=e.message;}};section.append(b);}if(report.payload.project){const restore=document.createElement('button');restore.type='button';restore.textContent='이 설계 복원';restore.onclick=async()=>{try{const file=files.find(f=>f.object_path.endsWith('/project.json'));if(!file)throw Error('프로젝트 원본 첨부가 없습니다.');const project=JSON.parse(await(await store.download(report,file)).text()),result=restoreProject(project);status.textContent=result.verified?'서버 설계 복원 완료 · 형상·체결·발주 수량 일치':'서버 설계 입력 복원 완료';}catch(e){status.textContent=e.message;}};section.append(restore);}}catch(e){status.textContent=e.message;open.disabled=false;}};}status.textContent=rows.length?'서버에 저장된 자료를 선택하세요.':'서버에 저장된 자료가 없습니다.';}catch(e){status.textContent=e.message;}};
window.addEventListener('shared-proposal-ready',({detail})=>{lastProposal=detail;status.textContent='제안서 다운로드 완료 후 공용 저장 버튼으로 같은 설계와 PDF를 서버에 보관할 수 있습니다.'});

const planPdfButton=document.createElement('button');
planPdfButton.type='button';
planPdfButton.textContent='배치도 PDF 한 장 저장';
button.before(planPdfButton);
planPdfButton.onclick=async()=>{
 if(job){status.textContent='다른 설계를 저장 중입니다.';return;}
 job={};
 button.disabled=true;
 planPdfButton.disabled=true;
 try{
  if(projectRestoring())throw Error('건물선 편집·보정을 완료한 뒤 저장하세요.');
  const layout=designSnapshot();
  if(!layout?.panels?.length)throw Error('설치영역을 지정하고 패널 배치를 먼저 적용하세요.');
  const revision=designRevision();
  const project=currentProject();
  const payload=permitPayload(project,layout);
  status.textContent='배치도 이미지 한 장을 준비하는 중입니다…';
  const map=await maps();
  if(!map?.work)throw Error('패널이 표시된 배치도 이미지를 가져오지 못했습니다.');
  const image=new Image();
  image.src=map.work;
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=1190;
  canvas.height=1684;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#152b3c';
  ctx.font='bold 40px sans-serif';
  ctx.fillText('태양광 설계 배치도',60,95,1070);
  ctx.font='25px sans-serif';
  ctx.fillText(payload.fields.address||'주소 미확인',60,145,1070);
  ctx.fillText(`모듈 ${layout.panels.length}장 · ${layout.kw} kWp · 설계 검토용`,60,185,1070);
  const scale=Math.min(1070/image.naturalWidth,1410/image.naturalHeight);
  ctx.drawImage(image,60+(1070-image.naturalWidth*scale)/2,220,image.naturalWidth*scale,image.naturalHeight*scale);
  const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.93));
  if(!jpeg)throw Error('배치도 이미지 변환에 실패했습니다.');
  const pdf=encodePdf([new Uint8Array(await jpeg.arrayBuffer())],canvas.width,canvas.height);
  if(revision!==designRevision())throw Error('배치가 변경됐습니다. 현재 설계로 다시 저장하세요.');
  const title=(payload.fields.address||'태양광').replace(/[\\/:*?"<>|]/g,'_');
  download(title+'-배치도.pdf',pdf);
  status.textContent='배치도 PDF 다운로드를 시작했습니다.';
 }catch(error){status.textContent=error.message;}
 finally{job=null;button.disabled=false;planPdfButton.disabled=false;}
};
