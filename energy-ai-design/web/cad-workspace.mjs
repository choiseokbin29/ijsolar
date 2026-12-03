import {cadExchangeDxf} from './cad-dxf.mjs';
const el=id=>document.getElementById(id),frame=el('editor');let exchange,dxf,dirty=false,saved=null,ready=false;
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function fail(message){el('error').textContent=/wgpu|webgl|webgpu/i.test(message)?'브라우저의 WebGPU/WebGL2 그래픽 지원을 확인하세요. 원본 DXF는 다운로드할 수 있습니다.':message;el('status').textContent='CAD 작업창을 열지 못했습니다. 원래 설계창은 유지됩니다.';}
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
window.addEventListener('message',async event=>{
 if(event.origin!==location.origin||event.source!==frame.contentWindow)return;
 const m=event.data;if(!m||typeof m.type!=='string')return;
 if(m.type==='cadcraft:ready'&&!ready){ready=true;frame.contentWindow.postMessage({type:'cadcraft:open',name:'energy-design-mm.dxf',bytes:new TextEncoder().encode(dxf)},location.origin);el('status').textContent=`CADCraft ${m.appVersion||''} · 도면 전달 완료 · ${exchange.entities.length}개 객체 · 단위 mm · ROOF/PANEL/POST/BASE/RAIL/BRACE 레이어`;}
 if(m.type==='cadcraft:dirty')dirty=m.dirty===true;
 if(m.type==='cadcraft:failed')fail(String(m.error||'CADCraft 시작 실패'));
 if(m.type==='cadcraft:save'&&(m.bytes instanceof ArrayBuffer||m.bytes instanceof Uint8Array)){
  saved={name:String(m.name||'edited.dxf').replace(/[\\/]/g,'_'),bytes:m.bytes};el('saved').disabled=false;
  download(saved.name,saved.bytes,'application/octet-stream');el('status').textContent='CAD 수정본을 다운로드했습니다. 원래 설계에는 아직 반영하지 않습니다.';
 }
});
try{
 const key=location.hash.slice(1);if(!/^energy-cad-[\da-f-]{36}$/.test(key))throw Error('설계 화면의 2D CAD 링크로 열어 주세요.');
 const payload=JSON.parse(sessionStorage.getItem(key)||'null');if(!payload||Date.now()-payload.createdAt>3600000)throw Error('전달 자료가 만료됐습니다. 현재 설계에서 다시 열어 주세요.');
 window.opener=null;exchange=payload.exchange;dxf=cadExchangeDxf(exchange);el('dxf').disabled=el('json').disabled=false;
 el('dxf').onclick=()=>download('energy-design-mm.dxf',dxf,'application/dxf');el('json').onclick=()=>download('energy-cad-exchange.json',JSON.stringify(exchange,null,2),'application/json');el('saved').onclick=()=>saved&&download(saved.name,saved.bytes,'application/octet-stream');
 el('status').textContent='CADCraft 로딩 중 · 첫 실행은 약 48MB 파일을 불러옵니다.';frame.src='/cadcraft/index.html?host=parent';
 setTimeout(()=>{if(!ready)fail('CAD 엔진 로딩이 지연됩니다. 연결을 확인한 뒤 다시 열어 주세요.');},90000);
}catch(error){fail(error.message);}
