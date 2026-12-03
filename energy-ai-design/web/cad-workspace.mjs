import {installCompatibleViewer} from './cad-compatible.mjs';
import {cadExchangeDxf} from './cad-dxf.mjs';
const el=id=>document.getElementById(id),frame=el('editor');let exchange,dxf,dirty=false,saved=null,ready=false,viewer=null,started=false;
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function mode(native){frame.hidden=!native;el('compatible').hidden=native;el('viewerTools').hidden=native;el('selection').hidden=native;}
function fail(message){mode(false);el('error').textContent=(viewer?'CADCraft 실행 오류 · ':'설계자료 연결 오류 · ')+message;el('status').textContent=viewer?'호환 2D로 도면 조회·선택·확대 및 DXF 다운로드를 계속할 수 있습니다.':'설계 화면에서 패널·구조물을 배치한 뒤 상단 2D CAD 링크로 다시 여세요.';}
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
 viewer=installCompatibleViewer(el('compatible'),exchange,e=>{el('selection').textContent=e.id+' · '+e.layer+(e.section?' · '+e.section:'')+(e.length_mm!==undefined?' · 모델 길이 '+e.length_mm.toFixed(1)+'mm':'')+' · 구역 '+e.zone;});
 for(const layer of exchange.layers){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=true;input.onchange=()=>viewer.layer(layer,input.checked);label.append(input,document.createTextNode(layer+' '));el('layers').append(label);}
 el('zoomIn').onclick=()=>viewer.zoom(1/1.3);el('zoomOut').onclick=()=>viewer.zoom(1.3);el('fit').onclick=()=>viewer.fit();
 el('compatibleMode').onclick=()=>{mode(false);el('status').textContent='호환 2D · '+exchange.entities.length+'개 객체 · 단위 mm';};
 el('nativeMode').disabled=false;el('nativeMode').onclick=()=>{mode(true);if(!started){started=true;el('status').textContent='CADCraft 로딩 중 · 첫 실행은 약 48MB 파일을 불러옵니다.';frame.src='/cadcraft/index.html?host=parent';setTimeout(()=>{if(!ready)fail('CAD 시작 지연');},90000);}};
 el('status').textContent='호환 2D 표시 완료 · '+exchange.entities.length+'개 객체 · 단위 mm · CADCraft 편집은 상단에서 별도로 엽니다.';
 mode(false);
}catch(error){fail(error.message);}
