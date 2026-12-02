import {bundleFiles} from './download-bundle.mjs';
import {SHARED_URL,SHARED_KEY} from './shared-config.mjs';
export function captureSharedDesign(current, metadata){
 const original=current();if(!original?.structure)throw Error('먼저 유효한 구조물 배치를 생성하세요.');
 const result=structuredClone(original),details=Object.freeze({...metadata}),revision=result.designRevision;
 return {result,details,assertCurrent(){const latest=current();if(!latest||(revision!=null?latest.designRevision!==revision:latest!==original))throw Error('파일 생성 중 설계가 변경됐습니다. 현재 설계로 다시 저장하세요.');}};
}
export function setupShared(current,{siteAddress=()=>''}={}){
const root=document.createElement('section');root.style.cssText='background:white;border:1px solid #adc6bb;padding:16px;border-radius:12px;margin:16px 0';root.innerHTML=`<h2>공용 자료방 · CAD·스케치업·PDF</h2><p>현재 설계의 DXF·SKP·PDF·설계값을 공용 자료방에 저장합니다. 부재는 중심선, 패널은 면으로 표현합니다.</p><details><summary>공용 자료방 로그인</summary><form id="shared-login"><label>이메일<input name="email" type="email" autocomplete="username" required></label><label>비밀번호<input name="password" type="password" autocomplete="current-password" required></label><button>로그인</button><button id="shared-signup" type="button">처음 사용 · 공용 계정 만들기</button></form><button id="shared-logout" type="button">로그아웃</button></details><label>보고서 제목<input id="shared-title" value="태양광 구조물 설계"></label><label>현장 주소<input id="shared-address"></label><button id="shared-generate" type="button" style="margin-top:12px">현재 설계를 공용 자료방에 저장</button><p id="shared-status" role="status"></p><div id="shared-files"></div><a href="https://taehaengseo.vercel.app/?shared=1" target="_blank" rel="noopener">자이온 태행서 열기 →</a>`;
(document.getElementById('structurePlanner')||document.querySelector('main')).append(root);const status=root.querySelector('#shared-status'),links=root.querySelector('#shared-files');let auth,saveJob=null;try{auth=JSON.parse(sessionStorage.getItem('energy-shared-auth')||'null')}catch{}
const persist=()=>{if(auth)sessionStorage.setItem('energy-shared-auth',JSON.stringify(auth));else sessionStorage.removeItem('energy-shared-auth')};
const request=async(path,body,token)=>{const r=await fetch(SHARED_URL+path,{method:'POST',headers:{apikey:SHARED_KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});let data;try{data=await r.json()}catch{throw Error('서버 응답을 확인할 수 없습니다.')}if(!r.ok)throw Error(data.error_description||data.msg||data.error||'요청 실패');return data};
root.querySelector('#shared-login').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget;status.textContent='로그인 확인 중…';try{auth=await request('/auth/v1/token?grant_type=password',{email:f.elements.email.value,password:f.elements.password.value});auth.expires_at=Math.floor(Date.now()/1000)+auth.expires_in;persist();f.elements.password.value='';status.textContent='공용 자료방 로그인 완료';}catch(e){status.textContent=e.message}};
root.querySelector('#shared-logout').onclick=()=>{saveJob?.abort();auth=null;persist();links.replaceChildren();status.textContent='로그아웃했습니다.'};
root.querySelector('#shared-generate').onclick=async e=>{
 const b=e.currentTarget;b.disabled=true;links.replaceChildren();let registeredReportId=null,uploaded=0,expected=0,committed=false;const controller=new AbortController();saveJob=controller;
 try{
  const address=siteAddress()||root.querySelector('#shared-address').value.trim();
  const snapshot=captureSharedDesign(current,{title:root.querySelector('#shared-title').value.trim(),address});
  const {result,details}=snapshot;if(!details.title||!details.address)throw Error('보고서 제목과 현장 주소를 확인하세요.');
  root.querySelector('#shared-address').value=details.address;
  if(!auth?.access_token)throw Error('위의 공용 자료방 로그인에서 기존 계정으로 로그인하세요.');
  const initialAuth=auth;
  if(auth.expires_at<Date.now()/1000+60){const refreshed=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:auth.refresh_token});controller.signal.throwIfAborted();if(auth!==initialAuth)throw Error('로그인 상태가 변경됐습니다.');auth=refreshed;auth.expires_at=Date.now()/1000+auth.expires_in;persist();}
  const session=auth,token=session.access_token,user=session.user?.id;
  const checkSession=()=>{controller.signal.throwIfAborted();if(auth!==session)throw Error('로그인 상태가 변경됐습니다.');};
  const guard=()=>{checkSession();snapshot.assertCurrent();};
  guard();status.textContent='고정된 설계로 DXF·SKP·PDF 생성 중… '+details.address;
  let data;
  if(result.designRevision!=null){
   const files=await bundleFiles(result,{signal:controller.signal,onProgress:msg=>{if(!controller.signal.aborted)status.textContent=msg+' · '+details.address;}});guard();
   if(!user)throw Error('다시 로그인하세요.');expected=files.length;const id=crypto.randomUUID();
   const send=async(path,body,type='application/json')=>{checkSession();const r=await fetch(SHARED_URL+path,{method:'POST',headers:{apikey:SHARED_KEY,Authorization:'Bearer '+token,'Content-Type':type},body:type==='application/json'?JSON.stringify(body):body,signal:controller.signal});if(!r.ok)throw Error('저장 실패 ('+r.status+')');};
   // Storage policy requires a report row first. Record the expected file count before uploading.
   await send('/rest/v1/reports',{id,owner_id:user,series_id:id,version:1,title:details.title,address:details.address,source_app:'energy-design',schema_version:'energy-structure/1',payload:{schema_version:'energy-structure/1',design_snapshot:result,parameters:result.parameters,quantity:{panels:result.panels.length,kw:result.kw,posts:result.structure.posts.length},geometry:{panels:result.panels.map(p=>p.points3)}},provenance:{generator:'current-design-snapshot',revision:result.designRevision,expected_file_count:expected}});
   registeredReportId=id;
   // Once registration starts, finish only this immutable snapshot, never the new design.
   const rows=[];for(const f of files){const path=user+'/'+id+'/'+f.name;await send('/storage/v1/object/shared-reports/'+path,f.blob,'application/octet-stream');uploaded++;status.textContent='고정 설계 저장 중 '+uploaded+'/'+expected+' · '+details.address;rows.push({report_id:id,kind:f.name.endsWith('.pdf')?'pdf':f.name.endsWith('.json')?'json':'attachment',bucket_id:'shared-reports',object_path:path,mime_type:f.name.endsWith('.pdf')?'application/pdf':'application/octet-stream',size_bytes:f.blob.size});}
   await send('/rest/v1/report_files',rows);committed=true;data={files:rows};
  }else{guard();data=await request('/functions/v1/shared-structure',{model:result.template.id,parameters:result.parameters,title:details.title,address:details.address},token);committed=true;}
  checkSession();for(const f of data.files){checkSession();const signed=await request('/storage/v1/object/sign/'+f.bucket_id+'/'+f.object_path,{expiresIn:3600},token);checkSession();const a=document.createElement('a');a.href=SHARED_URL+'/storage/v1'+signed.signedURL;a.textContent=f.object_path.split('/').pop();a.download=a.textContent;a.style.cssText='display:inline-block;margin:8px';a.target='_blank';a.rel='noopener';links.append(a);}
  let changed=false;try{snapshot.assertCurrent()}catch{changed=true}
  status.textContent='공용 자료방 저장 완료 · '+details.address+' · '+data.files.length+'개 파일'+(changed?' · 이전 설계 스냅샷 (현재 설계와 다름)':' · 현재 설계')+' · 태행서에서 같은 계정으로 불러오세요.';
 }catch(e){status.textContent=committed?'파일 저장 완료 · 다운로드 링크 준비 실패: '+e.message:registeredReportId?'저장 미완료 · 보고서 번호 '+registeredReportId+' · 저장 '+uploaded+'/'+expected+' · '+e.message:'저장 중단 · '+e.message;}finally{if(saveJob===controller)saveJob=null;b.disabled=false;}
};
const listButton=document.createElement('button');listButton.type='button';listButton.textContent='저장된 설계 목록';root.append(listButton);listButton.onclick=async()=>{try{if(!auth?.access_token)throw Error('공용 자료방에 로그인하세요.');const r=await fetch(SHARED_URL+'/rest/v1/reports?source_app=eq.energy-design&select=id,title,address,created_at,provenance,report_files(count)&order=created_at.desc&limit=30',{headers:{apikey:SHARED_KEY,Authorization:'Bearer '+auth.access_token}});if(!r.ok)throw Error('목록 조회 실패. 다시 로그인하세요.');links.replaceChildren();for(const row of await r.json()){const b=document.createElement('button');b.type='button';const count=row.report_files?.[0]?.count??0,expected=row.provenance?.expected_file_count;const incomplete=expected!=null&&count!==expected;b.textContent=row.title+' · '+(row.address||'주소 없음')+' · '+(incomplete?'저장 미완료 '+count+'/'+expected:expected!=null?'파일 '+count+'/'+expected:'기존 자료 · 파일 '+count);if(incomplete){b.disabled=true;links.append(b);continue;}b.onclick=async()=>{try{const f=await fetch(SHARED_URL+'/rest/v1/report_files?report_id=eq.'+encodeURIComponent(row.id)+'&select=bucket_id,object_path',{headers:{apikey:SHARED_KEY,Authorization:'Bearer '+auth.access_token}});if(!f.ok)throw Error('파일 조회 실패');for(const file of await f.json()){const signed=await request('/storage/v1/object/sign/'+file.bucket_id+'/'+file.object_path,{expiresIn:3600},auth.access_token),a=document.createElement('a');a.href=SHARED_URL+'/storage/v1'+signed.signedURL;a.textContent=file.object_path.split('/').pop();a.target='_blank';a.rel='noopener';links.append(a)}}catch(e){status.textContent=e.message}};links.append(b)}status.textContent='저장된 설계를 선택하면 첨부 파일을 열 수 있습니다.'}catch(e){status.textContent=e.message}};
window.addEventListener('energy-shared-session',()=>{try{auth=JSON.parse(sessionStorage.getItem('energy-shared-auth')||'null')}catch{auth=null}});
root.querySelector('#shared-signup').onclick=async()=>{const f=root.querySelector('#shared-login');if(!f.reportValidity())return;if(f.elements.password.value.length<8){status.textContent='새 비밀번호는 8자 이상으로 입력하세요.';return}const b=root.querySelector('#shared-signup');b.disabled=true;try{const data=await request('/auth/v1/signup',{email:f.elements.email.value.trim(),password:f.elements.password.value});if(data.access_token){auth={...data,expires_at:Date.now()/1000+data.expires_in};persist();status.textContent='공용 계정 등록 및 로그인 완료';}else status.textContent='계정 등록 요청 완료 · 이메일의 확인 링크를 누른 뒤 로그인하세요. 기존 계정이면 로그인하세요.';}catch(error){status.textContent=error.message}finally{f.elements.password.value='';b.disabled=false}};
if(auth)status.textContent='공용 자료방 로그인 정보가 있습니다.';
}

