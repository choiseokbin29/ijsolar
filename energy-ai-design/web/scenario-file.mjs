// Restore only the project JSON from this application's uncompressed proposal ZIP.
export async function readScenarioFile(file){
 if(file.size>500*1024*1024)throw Error('파일은 500MB 이하로 선택하세요.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(bytes[0]!==0x50||bytes[1]!==0x4b){if(bytes.length>20*1024*1024)throw Error('프로젝트 JSON이 너무 큽니다.');return JSON.parse(new TextDecoder().decode(bytes));}
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=p=>view.getUint16(p,true),u32=p=>view.getUint32(p,true);
 let end=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}
 if(end<0||u16(end+4)||u16(end+6))throw Error('지원하지 않는 ZIP 형식입니다.');
 let pos=u32(end+16),found=null;const count=u16(end+10);
 for(let i=0;i<count;i++){
  if(pos+46>end||u32(pos)!==0x02014b50)throw Error('ZIP 목록이 손상됐습니다.');
  const length=u16(pos+28),extra=u16(pos+30),comment=u16(pos+32);if(pos+46+length+extra+comment>end)throw Error('ZIP 목록이 잘렸습니다.');
  const name=new TextDecoder().decode(bytes.subarray(pos+46,pos+46+length));
  if(name==='project.json'){
   if(found)throw Error('project.json이 중복된 ZIP입니다.');
   const size=u32(pos+24),packed=u32(pos+20),local=u32(pos+42);
   if(u16(pos+8)&1||u16(pos+10)!==0||size!==packed)throw Error('앱에서 내려받은 원본 ZIP 또는 압축을 푼 project.json을 선택하세요.');
   if(size>20*1024*1024||local+30>pos||u32(local)!==0x04034b50)throw Error('프로젝트 파일 크기나 ZIP 헤더를 확인하세요.');
   const start=local+30+u16(local+26)+u16(local+28);if(start+size>u32(end+16))throw Error('프로젝트 파일이 잘렸습니다.');
   const data=bytes.subarray(start,start+size);let crc=0xffffffff;for(const n of data){crc^=n;for(let b=0;b<8;b++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}if(((crc^0xffffffff)>>>0)!==u32(pos+16))throw Error('프로젝트 파일 검증에 실패했습니다.');
   found=JSON.parse(new TextDecoder().decode(data));
  }
  pos+=46+length+extra+comment;
 }
 if(!found)throw Error('project.json이 없습니다. 고객 제안서 전체 ZIP을 선택하세요.');return found;
}
export function scenarioMetadata(project){return {schema:'energy-installation-scenario/1',status:'실측 전 설치 시나리오 · 실측 입력 후에도 검토용',setback_m:Number(project?.fields?.pvSetback??.5),roofs:(project?.roofs||[]).map((r,i)=>({roof:i+1,source:r.source,confirmed:r.confirmed===true,points:r.points,originalPoints:r.originalPoints,measurement:r.measurement||null,scenarioBaseline:r.scenarioBaseline||null})),survey_input_present:!!project?.roofs?.some(r=>r.measurement),scope:'사진·공공좌표 기반 참고 배치. 입력된 실측 길이는 해당 변의 보정 근거이며 전체 현장 검증을 의미하지 않습니다.'};}
