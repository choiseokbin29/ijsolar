const fields={panel:['widthMm','lengthMm','weightKg','ratedVoltageV','frameMm','watts','voc','vmp','isc','imp','betaVoc','betaVmp','railOffset','torqueNm'],inverter:['acKw','maxDc','mpptMin','mpptMax','maxImp','maxIsc','stringIsc','mppts','acMax'],clamp:['j3Frame','clampRailOverhang','torqueNm'],bracket:['connectorInsertion','bracketClearance','torqueNm'],anchor:['diameterMm','lengthMm','embedmentMm','tensionKn','shearKn','torqueNm']};
export const productTemplate=kind=>({schema:'energy-product/1',id:kind+'-custom',kind,manufacturer:'',model:'',source:'',revision:'',spec:Object.fromEntries((fields[kind]||[]).map(k=>[k,null])),notes:'제품자료 확인 전 입력안'});
export function validateProduct(raw){if(!raw||raw.schema!=='energy-product/1'||!fields[raw.kind])throw Error('제품 종류·스키마를 확인하세요.');const p={schema:raw.schema};for(const k of ['id','kind','manufacturer','model','source','revision','notes']){p[k]=String(raw[k]??'').trim();if(p[k].length>2000)throw Error('제품 설명이 너무 깁니다.');}if(!/^[a-zA-Z0-9_-]{1,80}$/.test(p.id)||!p.model)throw Error('영문 제품 ID와 모델명이 필요합니다.');p.spec={};for(const k of fields[p.kind]){const v=raw.spec?.[k];if(v===null||v===undefined||v===''){p.spec[k]=null;continue;}const n=Number(v);if(!Number.isFinite(n)||(!k.startsWith('beta')&&n<=0))throw Error(k+' 값을 확인하세요.');if(k==='railOffset'&&(n>=.5||n<=0))throw Error('지지 위치는 0~0.5 사이 비율입니다.');if(k==='mppts'&&!Number.isInteger(n))throw Error('MPPT 수는 정수입니다.');p.spec[k]=n;}return p;}
export function productPatch(raw,cfg={}){const p=validateProduct(raw),s=p.spec,patch={productSelections:{...cfg.productSelections,[p.kind]:p}},copy=(a,b,key)=>{if(s[a]!==null)b[key||a]=s[a];};
if(p.kind==='panel'){patch.productPanelFields={};for(const [a,b]of [['widthMm','pvWidth'],['lengthMm','pvLength'],['watts','pvWatts']])copy(a,patch.productPanelFields,b);copy('frameMm',patch,'j3Frame');copy('railOffset',patch);patch.electricalSettings={...cfg.electricalSettings,moduleModel:p.manufacturer+' '+p.model,moduleSource:p.source+' '+p.revision};for(const k of ['watts','voc','vmp','isc','imp','betaVoc','betaVmp'])patch.electricalSettings[k]=s[k]??'';}
if(p.kind==='inverter'){patch.electricalSettings={...cfg.electricalSettings,inverterModel:p.manufacturer+' '+p.model,inverterSource:p.source+' '+p.revision};for(const k of fields.inverter)patch.electricalSettings[k]=s[k]??'';if(s.mppts===null)patch.electricalSettings.mppts=2;}
if(p.kind==='clamp')for(const k of ['j3Frame','clampRailOverhang'])copy(k,patch);
if(p.kind==='bracket')for(const k of ['connectorInsertion','bracketClearance'])copy(k,patch);
return patch;}

// UI labels are intentionally separate from the persistent JSON field names.
export const productFieldPresentation={
 weightKg:['장당 중량','kg'],ratedVoltageV:['모듈 정격전압 (명판 확인)','V'],
 widthMm:['패널 가로','mm'],lengthMm:['패널 세로','mm'],frameMm:['프레임 높이','mm'],watts:['정격 출력','W'],
 voc:['개방전압 Voc','V'],vmp:['최대출력 전압 Vmp','V'],isc:['단락전류 Isc','A'],imp:['최대출력 전류 Imp','A'],
 betaVoc:['Voc 온도계수','%/℃'],betaVmp:['Vmp 온도계수','%/℃'],railOffset:['양끝 지지 위치','%'],torqueNm:['제조사 체결 토크','N·m'],
 acKw:['정격 AC 출력','kW'],maxDc:['최대 DC 입력전압','V'],mpptMin:['MPPT 최저 전압','V'],mpptMax:['MPPT 최고 전압','V'],
 maxImp:['MPPT 운전전류 한도','A'],maxIsc:['MPPT 단락전류 한도','A'],stringIsc:['커넥터 단락전류 한도','A'],mppts:['MPPT 수','개'],acMax:['최대 AC 전류','A'],
 j3Frame:['호환 프레임 높이','mm'],clampRailOverhang:['C형강 끝단 여유','mm'],connectorInsertion:['삽입 길이','mm'],bracketClearance:['편측 끼움 여유','mm'],
 diameterMm:['앵커 지름','mm'],embedmentMm:['매입 깊이','mm'],tensionKn:['인장 허용값 (근거 필요)','kN'],shearKn:['전단 허용값 (근거 필요)','kN']
};
export function productFormValue(key,value){return value===null||value===undefined?'':String(key==='railOffset'?Number(value)*100:value);}
export function productStoredValue(key,value){if(String(value??'').trim()==='')return null;const n=Number(value);if(!Number.isFinite(n))throw Error((productFieldPresentation[key]?.[0]||key)+' 값을 확인하세요.');return key==='railOffset'?n/100:n;}
