// All requests use the signed-in user's JWT and existing private Storage RLS.
export const REPORT_BUCKET='shared-reports';
const limit=50*1024*1024;
export async function sha256(blob){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))].map(n=>n.toString(16).padStart(2,'0')).join('');}
export function reportComplete(report,files){const expected=report.provenance?.expected_file_count;return Number.isInteger(expected)&&expected>0&&files.length===expected;}
export function reportPath(file,owner,id){const parts=String(file.object_path||'').split('/');if(file.bucket_id!==REPORT_BUCKET||parts[0]!==owner||parts[1]!==id||parts.length!==3||parts.some(p=>!p||p==='.'||p==='..'))throw Error('첨부 경로가 현재 사용자·보고서와 일치하지 않습니다.');return parts.map(encodeURIComponent).join('/');}
export function createReportStore({url,key,getSession,fetcher=fetch}){
 async function api(path,options={},auth){auth??=await getSession();const r=await fetcher(url+path,{...options,headers:{apikey:key,Authorization:'Bearer '+auth.access_token,...options.headers},cache:'no-store'});if(!r.ok){let d;try{d=await r.json()}catch{}throw Error(d?.message||d?.error_description||'공용 저장소 요청 실패 ('+r.status+')');}return r;}
 const json=(method,body)=>({method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 async function readFile(report,file,auth){const path=reportPath(file,auth.user.id,report.id),blob=await(await api('/storage/v1/object/authenticated/'+REPORT_BUCKET+'/'+path,{},auth)).blob();if(blob.size>limit||blob.size!==Number(file.size_bytes))throw Error('첨부 파일 크기가 저장 기록과 다릅니다.');const expected=report.provenance?.file_sha256?.[file.object_path.split('/').at(-1)];if(expected&&await sha256(blob)!==expected)throw Error('첨부 파일 무결성 검사에 실패했습니다.');return blob;}
 return {
 async save({title,address='',payload,entries,onProgress=()=>{}}){
  if(!entries?.length||entries.length>20||entries.some(e=>!e.blob||e.blob.size>limit||!/^[-\w.]+$/.test(e.name))||new Set(entries.map(e=>e.name)).size!==entries.length||entries.reduce((n,e)=>n+e.blob.size,0)>60*1024*1024)throw Error('첨부 이름·개수·용량을 확인하세요. 파일당 50MB, 합계 60MB 이하입니다.');
  const auth=await getSession(),id=crypto.randomUUID(),hashes={};for(const e of entries)hashes[e.name]=await sha256(e.blob);
  const report={id,owner_id:auth.user.id,series_id:id,version:1,title:title.slice(0,300),address,source_app:'energy-design',schema_version:payload.schema_version||payload.schema||'1.0',payload,provenance:{...(payload.provenance||{}),expected_file_count:entries.length,file_sha256:hashes,saved_at:new Date().toISOString()}};
  await api('/rest/v1/reports',json('POST',report),auth);let finalized=false;
  try{const files=[];for(const [i,e]of entries.entries()){onProgress('공용 저장 중 '+(i+1)+'/'+entries.length);const path=auth.user.id+'/'+id+'/'+e.name;await api('/storage/v1/object/'+REPORT_BUCKET+'/'+path,{method:'POST',headers:{'Content-Type':e.blob.type||'application/octet-stream'},body:e.blob},auth);files.push({report_id:id,kind:e.kind,bucket_id:REPORT_BUCKET,object_path:path,mime_type:e.blob.type||'application/octet-stream',size_bytes:e.blob.size});}
   // Verify bytes before publishing the complete attachment index.
   for(const file of files){onProgress('업로드 무결성 확인 중');await readFile(report,file,auth);}
   await api('/rest/v1/report_files',json('POST',files),auth);finalized=true;
   const checked=await this.load(id);if(!reportComplete(checked.report,checked.files))throw Error('서버 저장 목록 확인 실패');return checked.report;
  }catch(error){throw Error((finalized?'파일 저장 완료 · 목록 확인 실패':'저장 미완료 · 다시 저장 필요')+' · '+id+' · '+error.message);}
 },
 async list(){const auth=await getSession();return(await api('/rest/v1/reports?select=id,title,address,created_at,provenance,report_files(count)&source_app=eq.energy-design&owner_id=eq.'+encodeURIComponent(auth.user.id)+'&order=created_at.desc&limit=50',{},auth)).json();},
 async load(id){if(!/^[a-f\d-]{36}$/i.test(id))throw Error('보고서 번호를 확인하세요.');const auth=await getSession(),rows=await(await api('/rest/v1/reports?select=*&id=eq.'+id+'&owner_id=eq.'+encodeURIComponent(auth.user.id),{},auth)).json();if(rows.length!==1)throw Error('본인 보고서를 찾을 수 없습니다.');const report=rows[0],files=await(await api('/rest/v1/report_files?select=*&report_id=eq.'+id,{},auth)).json();if(!reportComplete(report,files))throw Error('첨부 저장이 완료되지 않은 보고서입니다.');for(const file of files)reportPath(file,auth.user.id,id);return {report,files};},
 async download(report,file){return readFile(report,file,await getSession());}
 };
}
