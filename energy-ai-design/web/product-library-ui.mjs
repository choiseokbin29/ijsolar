import catalog from './ks-catalog.mjs';
import {productTemplate,validateProduct,productPatch,productFieldPresentation,productFormValue,productStoredValue} from './product-library.mjs';
import {designSnapshot} from './design-state.mjs';
const root=document.getElementById('structurePlanner');
if(root){
 const box=document.createElement('section');box.id='productLibrary';box.innerHTML=`<style>#productLibrary [hidden]{display:none!important}</style><h2>제품 규격 라이브러리</h2>
 <details id="productFormPanel"><summary>제품 등록·수정 / 저장 제품 선택</summary><p>제조사 자료 기준으로 입력하고 저장하세요. 모르는 값은 비워 두세요. 등록은 제품 인증이나 구조 안전 승인이 아닙니다.</p>
 <div class="product-grid"><label>제품 종류<select id="productKind"><option value="panel">패널</option><option value="inverter">인버터</option><option value="clamp">클램프</option><option value="bracket">브래킷</option><option value="anchor">앵커</option></select></label><label id="krModeLabel">제품 선택 방식<select id="krMode"><option value="kr">국내 생산 · KS 목록</option><option value="manual">외국 제품 직접 입력</option><option value="saved">별도 저장 제품 · 기존 자료</option></select></label>
 <label id="krMakerLabel">국내 제조사<select id="krMaker"></select></label><label id="krFilterLabel">모델명 검색<input id="krFilter" type="search" placeholder="모델명 일부 또는 설비코드"></label><label id="krModelLabel">모델명<select id="krModel"></select></label>
 <label id="savedLabel">저장 제품<select id="productSelect"><option value="">새 제품</option></select></label></div>
 <div class="product-actions"><button id="productNew" type="button">새 제품 작성</button><button id="productFromLayout" type="button">현재 패널 치수 가져오기</button></div>
 <p id="krHint"></p><a id="krLink" hidden target="_blank" rel="noopener noreferrer">공단 KS 상세정보 확인 ↗</a><h3>기본 정보</h3><div class="product-grid"><label>제조사<input id="productManufacturer" autocomplete="off" placeholder="제조사명"></label><label>모델명 (필수)<input id="productModel" autocomplete="off" placeholder="정확한 모델명"></label><label>제조사 자료 출처<input id="productSource" placeholder="자료명 또는 URL"></label><label>개정일·버전<input id="productRevision" placeholder="예: 2026-01"></label></div>
 <h3>제품 규격</h3><div id="productSpecFields" class="product-grid"></div>
 <p id="productFieldHelp"></p><label>비고·적용 조건<textarea id="productNotes" rows="2" placeholder="확인한 조건 또는 미확인 항목"></textarea></label>
 <div class="product-actions"><button id="productSave" type="button">제품 등록·수정</button><button id="productApply" type="button">현재 설계에 적용</button></div><p id="productStatus" role="status"></p>
 <details id="productAdvanced"><summary>고급 · 제품 ID 및 JSON 가져오기/내보내기</summary><label>제품 ID<input id="productId" autocomplete="off"></label><label>제품 규격 JSON (고급 편집)<textarea id="productEditor" rows="12"></textarea></label><button id="productReadJson" type="button">JSON 내용을 일반 양식에 반영</button><div class="product-actions"><button id="productExport" type="button">제품 목록 JSON 저장</button><label>제품 목록 불러오기<input id="productImport" type="file" accept=".json"></label></div></details>
 <p>패널 치수·전기 명판과 체결 규격을 연결합니다. 토크·하중·앵커 성능은 근거 기록만 저장하며 자동 안전 판정은 하지 않습니다.</p></details>`;
 box.style.cssText='border:2px solid #236257;border-radius:8px;padding:12px;margin:12px 0';
 (root.querySelector('h2')||root).after(box);const el=id=>box.querySelector('#'+id),kindName={panel:'패널',inverter:'인버터',clamp:'클램프',bracket:'브래킷',anchor:'앵커'};
 let products=[];try{products=JSON.parse(localStorage.getItem('energy-product-library/1')||'[]').map(validateProduct);}catch{el('productStatus').textContent='저장 제품을 읽지 못했습니다. 원본 저장소는 유지합니다.';}
 const status=t=>el('productStatus').textContent=t,safe=fn=>async()=>{try{await fn();}catch(e){status(e.message);}};
 const meta={id:'productId',manufacturer:'productManufacturer',model:'productModel',source:'productSource',revision:'productRevision',notes:'productNotes'};
 function read(){const p=productTemplate(el('productKind').value);for(const [key,id]of Object.entries(meta))p[key]=el(id).value;for(const input of el('productSpecFields').querySelectorAll('input')){if(input.validity.badInput)throw Error(input.parentElement.textContent+' 값을 확인하세요.');p.spec[input.dataset.spec]=productStoredValue(input.dataset.spec,input.value);}return p;}
 function syncJson(){try{el('productEditor').value=JSON.stringify(read(),null,2);}catch{/* invalid in-progress input stays visible */}}
 const kind=()=>el('productKind').value, domestic=()=>catalog[kind()]&&el('krMode').value==='kr';
 function draw(){
  const select=el('productSelect');select.replaceChildren(new Option('새 제품',''));
  for(const p of products.filter(p=>p.kind===kind()))select.add(new Option([p.manufacturer,p.model].filter(Boolean).join(' '),p.id));
  el('krModeLabel').hidden=!catalog[kind()];
  for(const name of ['krMakerLabel','krFilterLabel','krModelLabel'])el(name).hidden=!domestic();
  el('savedLabel').hidden=!!catalog[kind()]&&el('krMode').value!=='saved';
  el('productNew').hidden=!!domestic();
 }
 function resetChoice(){
  draw();edit(newProduct());status('');
  el('krHint').textContent=domestic()?'한국에너지공단 KS · 제조공장 한국 · 사용 상태 · 2026-12-12 기준. 대표 모델만 일부 규격이 있습니다.':catalog[kind()]?'직접 입력한 제품은 이 기기의 별도 저장 제품에서 다시 선택합니다.':'';
  el('krFilter').value='';el('krFilter').disabled=true;el('krLink').hidden=true;el('krMaker').replaceChildren(new Option('제조사 선택',''));
  for(const name of Object.keys(catalog[kind()]||{}))el('krMaker').add(new Option(name,name));
  el('krModel').replaceChildren(new Option('모델 선택',''));
 }
 el('krMode').onchange=resetChoice;
 el('krMaker').onchange=()=>{el('krFilter').value='';el('krFilter').disabled=!el('krMaker').value;filterModels();};
 el('krFilter').oninput=filterModels;
 function filterModels(){
  el('krLink').hidden=true;
  const term=el('krFilter').value.trim().toLowerCase();
  edit(newProduct());status('');
  const maker=el('krMaker').value;el('productManufacturer').value=maker;
  el('krModel').replaceChildren(new Option('모델 선택',''));
  for(const [name,code,spec] of catalog[kind()][maker]||[])if((name+' '+code).toLowerCase().includes(term))el('krModel').add(new Option(name+(spec?' · 일부 규격 있음':''),code));
  if(maker)status('검색 결과 '+(el('krModel').options.length-1)+'건');syncJson();
 };
 el('krModel').onchange=()=>{
  const manufacturer=el('krMaker').value;
  const row=catalog[kind()][manufacturer]?.find(r=>r[1]===el('krModel').value);
  if(!row){filterModels();return;}
  const [model,code,spec]=row;
  const p=newProduct();Object.assign(p,{manufacturer,model,source:'https://www.knrec.or.kr/biz/ks_cert/view.do?model_regi_no='+code});
  el('krLink').href=p.source;el('krLink').hidden=false;Object.assign(p.spec,spec||{});p.notes='KS '+code+' · 미확인 사양은 제조사 자료로 보완';edit(p);
  status(spec?'일부 규격 불러옴 · 치수 방향과 빈칸을 확인하세요.':'모델명만 확인됨 · 규격을 입력하세요.');
 };
 function saved(p){el('productKind').value=p.kind;el('krMode').value='saved';resetChoice();edit(p);}
 function checked(){
  const p=validateProduct(read());
  if(domestic()&&!catalog[p.kind][el('krMaker').value]?.some(([name,code])=>code===el('krModel').value&&name===p.model&&p.manufacturer===el('krMaker').value))throw Error('국내 제조사와 모델을 선택하거나 직접 입력으로 변경하세요.');
  if(catalog[p.kind]&&!p.manufacturer)throw Error('제조사를 입력하세요.');
  return p;
 }
 function edit(p){el('productKind').value=p.kind;for(const [key,id]of Object.entries(meta))el(id).value=p[key]??'';const fields=el('productSpecFields');fields.replaceChildren();for(const key of Object.keys(productTemplate(p.kind).spec)){let [name,unit]=productFieldPresentation[key]||[key,''];if(key==='lengthMm'&&p.kind==='anchor')name='앵커 전체 길이';const label=document.createElement('label'),input=document.createElement('input');input.type='number';input.step=key==='mppts'?'1':'any';if(!key.startsWith('beta'))input.min=key==='railOffset'?'0.01':'0.000001';if(key==='railOffset')input.max='49.99';input.inputMode=key==='mppts'?'numeric':'decimal';input.id='productSpec-'+key;input.dataset.spec=key;input.value=productFormValue(key,p.spec?.[key]);input.placeholder='미확인';label.append(document.createTextNode(name+' ('+unit+')'),input);fields.append(label);}
 el('productFieldHelp').textContent=p.kind==='panel'?'지지 위치는 패널 양끝부터의 비율입니다. 예: 20% 입력 → 20% / 80% 지지.':p.kind==='anchor'?'앵커 치수와 하중은 근거 기록용이며 3D 자동 연동은 지원하지 않습니다.':'실제 제조사 명판 및 허용 조건을 확인하세요.';
 el('productFromLayout').hidden=p.kind!=='panel';el('productSelect').value=products.some(x=>x.id===p.id)?p.id:'';syncJson();}
 const newProduct=()=>({...productTemplate(el('productKind').value),id:el('productKind').value+'-'+Date.now().toString(36)});
 el('productNew').onclick=()=>{edit(newProduct());status('새 제품 입력 양식');el('productModel').focus();};el('productKind').onchange=()=>{el('krMode').value='kr';resetChoice();};
 el('productSelect').onchange=()=>{const p=products.find(p=>p.id===el('productSelect').value);edit(p||newProduct());status(p?'저장 제품 불러옴':'새 제품 입력 양식');};
 box.addEventListener('input',e=>{if(e.target.id!=='productEditor'&&e.target.id!=='productImport'&&e.target.id!=='productKind'&&e.target.id!=='productSelect')syncJson();});
 el('productFromLayout').onclick=()=>{for(const [k,id]of [['widthMm','pvWidth'],['lengthMm','pvLength'],['watts','pvWatts']]){const value=document.getElementById(id)?.value;if(value&&el('productSpec-'+k))el('productSpec-'+k).value=value;}syncJson();status('현재 입력된 패널 치수·출력을 가져왔습니다. 제조사와 모델명은 직접 확인하세요.');};
 el('productReadJson').onclick=safe(()=>{const p=validateProduct(JSON.parse(el('productEditor').value));saved(p);status('JSON 내용을 일반 양식에 반영했습니다. 저장하려면 제품 등록·수정을 누르세요.');});
 el('productSave').onclick=safe(()=>{const p=checked(),next=products.filter(x=>x.id!==p.id).concat(p);localStorage.setItem('energy-product-library/1',JSON.stringify(next));products=next;saved(p);status('제품 저장됨 · '+p.model+' · 출처 '+(p.source||'미입력')+' · 적용 전 제조사 조건 확인 필요');});
 el('productApply').onclick=safe(()=>{const r=designSnapshot();if(!r?.structure||r.mixed)throw Error('단일 설계 구역을 선택하세요.');const p=checked();
 if(p.kind==='panel'&&!(p.spec.watts&&p.spec.widthMm&&p.spec.lengthMm))throw Error('패널 출력·가로·세로를 입력하세요.');
 if(p.kind==='inverter'&&!(p.spec.mppts&&p.spec.acKw))throw Error('인버터 정격 출력과 MPPT 수를 확인해 입력하세요.');
 window.dispatchEvent(new CustomEvent('apply-product-selection',{detail:productPatch(p,r.structure.cfg)}));status('적용 요청됨 · 배치 상태와 아래 선택 제품 기록을 확인하세요. 실패 시 이전 설계를 유지합니다.');});
 el('productExport').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(products,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='product-library.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);};
 el('productImport').onchange=safe(async()=>{const f=el('productImport').files[0];if(!f)return;if(f.size>1000000)throw Error('1MB 이하 JSON을 선택하세요.');const list=JSON.parse(await f.text());if(!Array.isArray(list)||list.length>500)throw Error('500개 이하 제품 배열이 필요합니다.');const next=list.map(validateProduct);if(new Set(next.map(p=>p.id)).size!==next.length)throw Error('중복 제품 ID가 있습니다.');localStorage.setItem('energy-product-library/1',JSON.stringify(next));products=next;saved(products[0]||newProduct());status('제품 목록 불러옴');});
 const selected=document.createElement('p');box.append(selected);function refresh(){selected.textContent='현재 설계 선택: '+(Object.values(designSnapshot()?.structure?.cfg?.productSelections||{}).map(p=>kindName[p.kind]+' '+p.model+' ['+(p.source||'출처 미입력')+']').join(' / ')||'없음');}window.addEventListener('solar-layout',refresh);resetChoice();refresh();
}
