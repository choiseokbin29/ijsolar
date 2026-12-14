import {ridgeCandidate,chooseOutline} from './roof-analysis.mjs';
import {productTemplate as ksTemplate,productPatch as ksPatch} from './product-library.mjs';
import {confirmedRoofHoles,ridgeExclusion} from './roof-obstacles.mjs';
import {buildingLookupDiagnostics} from './building-parcel.mjs';
import {automaticShadowSettings} from './shadow-row-packing.mjs';
import {designIntegrity,validateProject,assertIntegrity} from './project-integrity.mjs';
import {mergeDesigns} from './mixed-design.mjs';
import {tierPlans} from './tier-recommend.mjs';
import {publishDesign} from './design-state.mjs';
import {symmetricRectangle} from './roof-symmetry.mjs';
import {buildingCorrectionKey,correctedRoof,originalRoof,loadRoofCorrection,saveRoofCorrection} from './roof-correction.mjs';
import {structurePlan,defaultStructure} from './structure-plan.mjs';
import {installStructurePlanner} from './structure-ui.mjs';
import {layoutReport} from './layout-report.mjs';
import {apiBuildingRoof,apiBuildingDimensions} from './api-building.mjs';
import {request, resolveSite} from './parcel.mjs';
import {geographic,projectedFromWorld} from './base-map.mjs?v=api-first1';
import {siteLayout,simpleRing,rectangleFromThree} from './site-layout.mjs';
import {roofFaces,facetLayout,snapPoint,scaleRoof,distance,insetFacet,roofSurface,roofDesignViews,roofAssembly,gableFromOutline,splitRoofOutline} from './roof-precision.mjs';
const get=id=>document.getElementById(id),host=document.createElement('section');host.id='pvDesign';get('parcelBaseMap').before(host);
host.innerHTML=`<h2>위성사진 태양광 배치도</h2><div class="work"><label>설치 대상<select id="pvMode"><option value="ground">토지형 · 원본 지적 경계</option><option value="roof">건물형 · 실제 처마·용마루</option></select></label><button id="pvExport" type="button">위성사진 배치도 저장</button></div><div class="work"><button id="photoEdit" type="button">확대 사진 편집 · 200%</button></div><p id="photoEditStatus" role="status">주소 조회 후 확대 사진을 준비하세요.</p><fieldset id="boundaryChecks"><legend>검색 결과 선 표시</legend><label><input type="checkbox" id="showLandBoundary" checked> 땅선 · 지적 경계</label><label><input type="checkbox" id="showBuildingBoundary" checked> 건물선 · 사진에서 지정한 처마선</label></fieldset><p id="buildingStatus" role="status">건물형은 사진에서 처마 끝을 지정합니다.</p><div id="roofTools" hidden><button id="buildingLookup" type="button">건물 API 좌표 불러오기</button><label>처마선 점 개수<select id="roofMethod"><option value="gable">6점 · 처마 4점 + 용마루 2점</option><option value="four">4점 · 처마 모서리</option></select></label><button id="roofDetect" type="button" disabled>지붕 후보 자동 분리</button><p id="roofDetectStatus" role="status">사진을 분석해 후보를 먼저 제시합니다. 확인 전에는 배치하지 않습니다.</p><div id="roofCandidates"></div><button id="roofAccept" type="button" hidden>처마선 확인</button><p>사진의 처마 끝을 차례로 지정하세요. 처마선을 확인하고 패널 배치를 누른 뒤 각도를 조정하세요.</p><div id="buildingList"></div><div class="work"><button id="roofDraw" type="button">새 지붕 지정</button><button id="roofFinish" type="button">지붕 확정</button><button id="roofUndo" type="button">한 점 취소</button><button id="roofCancel" type="button">지정 취소</button></div><p id="roofGuide"></p><div id="roofList"></div><div id="roofEditor"></div></div><p id="roofPickStatus" role="status"></p><div class="work"><label>패널 방향 보정 °<input id="pvAngle" type="number" value="0" step="1"></label><input id="pvAngleSlider" aria-label="패널 방향 보정" type="range" min="-180" max="180" value="0"></div><div class="work"><button id="applyAngle" type="button">각도 적용</button><button id="applyLayout" type="button">배치 · 파란 선 그리기</button></div><p id="stepStatus" role="status">확대 사진 편집부터 진행하세요.</p><label>패널 겹침 농도 <output id="opacityValue">45%</output><input id="pvOpacity" aria-label="패널 겹침 농도" type="range" min="5" max="95" value="45"></label><details open><summary>패널·배치 조건</summary><div class="work"><label>패널 짧은 변 mm<input id="pvWidth" type="number" value="1304" min="100" step="1"></label><label>패널 긴 변 mm<input id="pvLength" type="number" value="2384" min="100" step="1"></label><label>패널 간격 mm<input id="pvPanelGap" type="number" value="20" min="0" step="1"></label></div><div class="work"><label>출력 W<input id="pvWatts" type="number" value="730" min="1"></label><label>기본 경사 °<input id="pvTilt" type="number" value="20" min="0" max="60"></label><label>토지 행 간격 m<input id="pvGap" type="number" value="0.8" min="0" step="0.1"></label><label>안쪽 이격 m<input id="pvSetback" type="number" value="0.5" min="0" step="0.01"></label></div></details><p id="pvStats" role="status">지번을 조회하세요.</p><div id="measurements"></div><p id="pvNote">지적선 원본은 이동·축척 변경하지 않습니다. 건물형 시작 이격은 50cm입니다. 사진에서 정한 처마선과 실측의 차이는 길이 보정으로 확인합니다.</p><style>#pvDesign{padding:14px 0}#boundaryChecks{display:flex;gap:16px;flex-wrap:wrap;border:1px solid #bdd7ca;padding:12px;margin:12px 0;font-size:16px}#boundaryChecks label{display:flex;align-items:center;gap:8px}#boundaryChecks input{width:22px;height:22px}body.hide-land-lines #map>path[fill-rule],body.hide-land-lines #boundaryLayer{display:none}#pvDesign input[type=number]{width:110px;font-size:16px}#pvDesign select{font-size:16px;max-width:100%}#roofTools[hidden]{display:none}#pvStats{font-size:18px;font-weight:700}#roofList,#buildingList{display:flex;gap:8px;flex-wrap:wrap}#baseMapViewport{height:clamp(380px,70dvh,780px)}#baseMapViewport.roof-picking{outline:3px solid #db4545}#pvAngleSlider{width:180px}#pvOpacity{width:240px}#roofEditor{padding:12px;background:#edf5f1;border-radius:10px;margin:10px 0}#measurements{overflow:auto}#precisionControls{position:sticky;bottom:0;z-index:10;background:#fff;padding:10px;border:1px solid #c8dcd3;border-radius:10px}#precisionControls[hidden]{display:none}#precisionCrosshair{position:absolute;left:50%;top:50%;width:32px;height:32px;margin:-16px;pointer-events:none;z-index:8;border:2px solid white;border-radius:50%;filter:drop-shadow(0 0 2px #111)}#precisionCrosshair:before,#precisionCrosshair:after{content:'';position:absolute;background:#ff344e}#precisionCrosshair:before{left:14px;top:-10px;width:2px;height:48px}#precisionCrosshair:after{top:14px;left:-10px;height:2px;width:48px}#precisionControls .work{margin:4px 0}#precisionAdd{background:#b12f42;color:white}#precisionReadout{font-size:14px;font-variant-numeric:tabular-nums}#precisionStep{width:100px}</style>`;
// Put the drawing first and keep secondary controls folded.
const mapPanel=get('parcelBaseMap');
host.before(mapPanel);
mapPanel.open=true;
mapPanel.querySelector('summary').textContent='설계 작업 화면';
const topbar=document.createElement('div');topbar.className='design-toolbar';
topbar.append(get('pvMode').closest('label'),get('buildingLookup'),get('photoEdit'),get('applyLayout'),get('applyAngle'));
mapPanel.querySelector('summary').after(topbar);
get('buildingLookup').textContent='건물 좌표 불러오기';
get('photoEdit').textContent='확대 사진 준비';get('applyLayout').textContent='패널 배치';
const expand=document.createElement('button');expand.type='button';expand.textContent='크게 보기';expand.setAttribute('aria-pressed','false');
get('baseMapControls').append(expand);
const expandedMapStyle=document.createElement('style');
expandedMapStyle.textContent=`
body.design-expanded main #solarWorkbench #parcelBaseMap.expanded-design[open],
body.design-expanded #parcelBaseMap.expanded-design[open]{
 position:fixed!important;inset:0!important;box-sizing:border-box!important;
 width:100%!important;height:100dvh!important;max-height:none!important;min-height:0!important;
 display:block!important;overflow:auto!important;margin:0!important;z-index:1600!important;
 padding:8px!important;background:white;
}
body.design-expanded #parcelBaseMap.expanded-design>.map-stage{
 height:auto!important;min-height:0!important;max-height:none!important;
}
body.design-expanded main #solarWorkbench #parcelBaseMap.expanded-design #baseMapViewport,
body.design-expanded #parcelBaseMap.expanded-design #baseMapViewport{
 height:var(--expanded-map-height,calc(100dvh - 170px))!important;
 min-height:200px!important;max-height:none!important;
}
body.design-expanded #parcelBaseMap.expanded-design>summary{display:none!important}
`;
document.head.append(expandedMapStyle);
const expandedViewport=get('baseMapViewport');
let previousMapScroll=0;
function sizeExpandedMap(){
 if(!mapPanel.classList.contains('expanded-design'))return;
 const offset=expandedViewport.getBoundingClientRect().top-mapPanel.getBoundingClientRect().top+mapPanel.scrollTop;
 const height=Math.max(200,Math.floor(mapPanel.clientHeight-offset-10));
 mapPanel.style.setProperty('--expanded-map-height',height+'px');
}
const expandedObserver=new ResizeObserver(sizeExpandedMap);
window.addEventListener('resize',sizeExpandedMap);
expand.onclick=()=>{
 const on=!mapPanel.classList.contains('expanded-design');
 if(on){
  previousMapScroll=mapPanel.scrollTop;
  const tools=get('mapExtraTools');
  if(tools)tools.open=false;
  mapPanel.open=true;
 }
 mapPanel.classList.toggle('expanded-design',on);
 document.body.classList.toggle('design-expanded',on);
 expand.textContent=on?'돌아가기':'크게 보기';
 expand.setAttribute('aria-pressed',String(on));
 if(on){
  mapPanel.scrollTop=0;
  for(const el of [mapPanel,get('placementDock'),get('mapEditActions'),get('manualRoofPanel')])if(el)expandedObserver.observe(el);
  sizeExpandedMap();
 }else{
  expandedObserver.disconnect();
  mapPanel.style.removeProperty('--expanded-map-height');
  mapPanel.scrollTop=previousMapScroll;
 }
 window.dispatchEvent(new Event('resize'));
 requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));
};

document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mapPanel.classList.contains('expanded-design'))expand.click()});
const settings=document.createElement('details');settings.id='designSettings';settings.innerHTML='<summary>선 표시 · 방향 · 패널 설정</summary>';
host.prepend(settings);
for(const node of [...host.children]){if(node===settings||node.tagName==='STYLE')continue;if(node.tagName==='H2'){node.remove();continue}if(node.id==='roofTools'||node.id==='roofPickStatus'||node.id==='stepStatus'||node.id==='pvStats')continue;settings.append(node)}
for(const d of settings.querySelectorAll('details'))d.open=false;
settings.append(get('pvExport'));
const apiResults=document.createElement('div');apiResults.className='building-results';apiResults.append(get('buildingStatus'),get('buildingList'));mapPanel.append(apiResults);host.prepend(get('roofTools'));host.append(settings);
for(const row of settings.querySelectorAll('.work'))if(!row.children.length)row.remove();
const angleControls=document.createElement('div');angleControls.id='layoutAngleControls';angleControls.className='work';angleControls.hidden=true;
angleControls.append(get('pvTilt').closest('label'),get('pvAngle').closest('label'),get('pvAngleSlider'));
topbar.after(angleControls);
const insetToggle=document.createElement('label');insetToggle.style.cssText='display:flex;align-items:center;gap:6px;font-size:13px;margin:4px 0 6px';
insetToggle.innerHTML='<input id="showInset50mm" type="checkbox" style="width:18px;height:18px">50mm 이격선 · 안쪽 5cm';angleControls.after(insetToggle);

get('applyAngle').setAttribute('aria-controls','layoutAngleControls');get('applyAngle').setAttribute('aria-expanded','false');
const angleStyle=document.createElement('style');angleStyle.textContent='#layoutAngleControls{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:4px 0 8px;padding:8px;border:1px solid #b2c8bf;border-radius:6px;background:#f4f9f7}#layoutAngleControls[hidden]{display:none}#layoutAngleControls label{font-size:13px;margin:0}#layoutAngleControls input[type=number]{width:80px;min-height:36px;font-size:14px}#layoutAngleControls input[type=range]{width:160px}';document.body.append(angleStyle);

const tidy=document.createElement('style');tidy.textContent=`
main{max-width:1200px;padding:8px 10px 28px}.brand{margin:0 0 6px}.brand img{width:30px;height:30px}.brand h1{font-size:19px}.brand small,#workspaceTabs{display:none}
#lookupPanel{margin:6px 0;padding:8px}#search>label{display:none}#search .controls{display:flex;flex-wrap:wrap;gap:5px}#search input[type=search]{flex:1 1 180px}#search button{width:auto;min-height:40px}#search #clearLookup{min-height:36px;margin:0}#status,#extras>summary{font-size:14px;margin:4px 0}
#parcelHistory{margin:6px 0;padding:8px}#parcelHistory h2{font-size:15px}#parcelSelections{display:flex;flex-wrap:wrap;gap:8px}
#result{padding:6px!important;margin:6px 0}#parcelBaseMap{margin:0}#parcelBaseMap>summary{font-size:15px;margin:0 0 5px;padding:3px 0;background:none;color:#16352e}
.design-toolbar{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:0 0 6px}.design-toolbar label{margin:0;flex:1 1 170px;font-size:0}.design-toolbar select{width:100%;min-height:40px;font-size:14px;border:1px solid #b2c8bf;border-radius:6px}.design-toolbar button{min-height:40px;padding:6px 9px;font-size:14px}
#baseMapViewport{height:clamp(360px,66dvh,820px)!important}#baseMapControls{right:auto;max-width:calc(100% - 12px)}#baseMapControls>button{font-size:14px}
#pvDesign{margin-top:8px!important}#designSettings{border:1px solid #cbdad5;border-radius:8px;padding:0 10px}#designSettings>summary{font-size:14px;margin:8px 0;font-weight:650}#pvDesign p{font-size:14px;line-height:1.45;margin:6px 0}#pvDesign p:empty{display:none}#pvDesign .work{margin:6px 0;gap:6px}#boundaryChecks{padding:6px 8px;margin:6px 0;gap:6px 16px}#boundaryChecks label{font-size:14px;margin:0;min-height:36px}#boundaryChecks legend{font-size:14px}#pvDesign input[type=number]{width:90px;min-height:40px}#pvDesign label{font-size:14px}#pvDesign button{min-height:40px}#roofTools{padding:8px 0}#roofTools>p{font-size:14px}#pvNote{font-size:14px}
body.design-expanded{overflow:hidden}#parcelBaseMap.expanded-design{position:fixed;inset:0;z-index:1000;background:#fff;padding:8px;display:flex;flex-direction:column}#parcelBaseMap.expanded-design>.map-stage{flex:1;min-height:0}#parcelBaseMap.expanded-design #baseMapViewport{height:100%!important}#parcelBaseMap.expanded-design #precisionControls{position:relative}#parcelBaseMap.expanded-design>summary{display:none}
@media(max-width:600px){.design-toolbar label{flex-basis:100%}.design-toolbar button{flex:1}#baseMapViewport{height:62dvh!important;min-height:330px}#lookupPanel #clearLookup{padding:4px}#pvDesign .work>label{flex:1 1 130px}}
`;document.body.append(tidy);

const controls=document.createElement('div');controls.id='precisionControls';controls.hidden=true;controls.innerHTML=`<p id="precisionReadout">사진의 모서리를 직접 누르세요.</p><div class="work"><button id="precisionUndo" type="button">한 점 취소</button><button id="tapFinish" type="button">지정 완료</button><button id="tapCancel" type="button">취소</button><label><input id="precisionSnap" type="checkbox">기존 선에 맞춤</label></div>`;get('baseMapViewport').after(controls);const crosshair=document.createElement('div');crosshair.id='precisionCrosshair';crosshair.hidden=true;

var structureConfig={...defaultStructure};let exclusionDrawing=false,exclusionDraft=[];
let correctionSession=null,manualSession=null,ridgeDraft=null,pendingRidge=null;
let automaticRoofRequest=null;let photoReady=false,photoRequest=0,angleReady=false,placementReady=false;let data=null,layout=null,roofs=[],draft=[],drawing=false,editPoint=-1,active=0,key='',cursor=null,proposalCandidates=[],detectRevision=0,apiFeatures=[],queryRevision=0,hasQueried=false;const f=n=>Number(n).toLocaleString('ko-KR',{maximumFractionDigits:2}),send=(type,detail)=>{if(type==='solar-layout'){decorateCorrection(detail);detail.obstacles=get('pvMode').value==='roof'?obstacleOverlay(roofs[active]):[];detail=publishDesign(detail);layout=detail;}return window.dispatchEvent(new CustomEvent(type,{detail}))},empty=()=>({panels:[],buildings:[],regions:[],mode:get('pvMode').value,kw:0,watts:+get('pvWatts').value,tilt:+get('pvTilt').value});
const ringsOf=d=>d.features.flatMap(f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates);
function notice(text){get('pvStats').textContent=text}function save(){if(correctionSession||manualSession)return;try{localStorage.setItem('roof-precision:'+key,JSON.stringify(roofs))}catch{notice('지붕 자동 저장 실패. 저장 공간을 확인하세요.')}}
function picking(on){drawing=on;controls.hidden=!on;crosshair.hidden=true;get('baseMapViewport').classList.toggle('roof-picking',on);send('site-roof-picking',{on,crosshair:false,finishOnDoubleTap:on&&editPoint<0&&!!(manualSession||correctionSession)});}
function guide(){const labels=['처마 모서리 1','같은 처마선 모서리 2','반대편 처마 모서리 3','남은 처마 모서리 4','1·4 사이 용마루 끝 5','2·3 사이 용마루 끝 6'];const text=editPoint>=0?'선택한 '+(editPoint+1)+'번 점의 새 위치를 사진에서 누르세요':get('roofMethod').value==='gable'?(labels[draft.length]||'6점 확인')+'을 사진에서 누르세요':get('roofMethod').value==='four'?'처마 모서리 '+(draft.length+1)+'/4를 사진에서 누르세요':'사진의 외곽 모서리를 차례로 누르세요';get('roofGuide').textContent=text;get('roofPickStatus').textContent=drawing?text:'';}
function editor(){get('roofList').replaceChildren();roofs.forEach((r,i)=>{const b=document.createElement('button');b.type='button';b.textContent='건물 '+(i+1)+(active===i?' · 선택':'');b.onclick=()=>{if(correctionSession||manualSession)return;active=i;editor();redraw()};get('roofList').append(b)});const r=roofs[active];get('roofAccept').hidden=!r||r.confirmed!==false;if(!r){get('roofEditor').innerHTML='';return}const points=[...r.points,...(r.ridge||[])];get('roofEditor').innerHTML=`<p>건물 ${active+1} · ${r.source==='photo-auto'?'사진 자동 검출 후보 · 확인 필요':r.source==='api'?'API 임시 외곽 · 처마선 확인 필요':'사진에서 지정'} · ${r.type==='gable'?'박공지붕 2면':'단일 지붕면'}</p><div class="work"><label>A면 경사 °<input id="roofTiltA" type="number" min="0" max="60" value="${r.tiltA}"></label>${r.type==='gable'?`<label>B면 경사 °<input id="roofTiltB" type="number" min="0" max="60" value="${r.tiltB}"></label>`:''}<button id="roofDelete" type="button">이 건물 삭제</button></div><p>사진 위 빨간 점을 손가락으로 끌어 수정하세요. 아래 점 수정 버튼으로도 조정할 수 있습니다.</p><div class="work">${points.map((_,i)=>`<button type="button" data-edit-point="${i}">${i+1}번 수정</button>`).join('')}</div><details><summary>실측 길이로 검증·보정</summary><p>처마 1–2 길이: ${f(distance(r.points[0],r.points[1]))}m. 원본 지적선은 바꾸지 않고 이 지붕 도형만 보정합니다.</p><label>실측 1–2 길이 m<input id="roofActual" type="number" step="0.01" min="0.1"></label><button id="roofCalibrate" type="button">실측 길이 적용</button>${r.calibration?`<p>보정 전 ${f(r.calibration.measured)}m / 실측 ${f(r.calibration.actual)}m / 차이 ${f(r.calibration.difference)}m. 사진과 다시 대조하세요.</p>`:''}</details>`;for(const id of ['roofTiltA','roofTiltB'])get(id)?.addEventListener('change',e=>{const n=Number(e.target.value);if(!Number.isFinite(n)||Math.abs(n)>45){notice('경사각은 -45~45도입니다.');return}const candidate={...r,[id==='roofTiltA'?'tiltA':'tiltB']:n};try{roofAssembly(candidate)}catch(e){notice(e.message);editor();return;}r[id==='roofTiltA'?'tiltA':'tiltB']=n;if(r.type!=='gable'){structureConfig={...structureConfig,roofTilt:n};}save();redraw()});get('roofDelete').onclick=()=>{roofs.splice(active,1);active=Math.max(0,active-1);save();editor();redraw()};for(const b of get('roofEditor').querySelectorAll('[data-edit-point]'))b.onclick=()=>{editPoint=+b.dataset.editPoint;draft=[];picking(true);const p=points[editPoint];send('site-map-center',p);guide();get('parcelBaseMap').scrollIntoView({block:'start',behavior:'smooth'})};get('roofCalibrate').onclick=()=>{try{const length=Number(get('roofActual').value),scaled=scaleRoof(r,length);scaled.scenarioBaseline=r.scenarioBaseline||{points:structuredClone(r.points),tiltA:r.tiltA,tiltB:r.tiltB,setback_m:+get('pvSetback').value};scaled.measurement={first_edge_m:length,entered_at:new Date().toISOString()};roofs[active]=scaled;save();editor();redraw()}catch(e){notice(e.message)}};}
function commit(points,type='flat',ridge=[]){if(manualSession){if(points.length<3||!simpleRing(points))throw Error('건물 모서리를 둘레 순서대로 3점 이상 찍으세요.');const roof={points:points.map(p=>p.slice()),originalPoints:points.map(p=>p.slice()),ridge:[],type:'flat',tiltA:0,tiltB:0,source:'manual',confirmed:true,displayName:'직접 지정 건물'};rememberOutline(manualSession);lastOutline.result=roof;const append=manualSession.append;if(!append&&get('mixedZones'))get('mixedZones').checked=false;roofs=append?[...manualSession.roofs,roof]:[roof];active=roofs.length-1;previousZone=null;manualSession=null;draft=[];editPoint=-1;picking(false);placementReady=!append;angleReady=!append;manualPanel.hidden=true;document.body.classList.remove('manual-roof-edit');save();editor();
 const placed=redraw();let status='직접 지정한 건물선 적용 완료';
 if(append)status+=' · 지붕 경사와 패널을 설정하세요.';
 else if(placed===false){status+=' · 패널 배치 재계산 필요: '+lastLayoutError;placementReady=false;angleReady=false;redraw();}
 else status+=layout?.panels?.length?' · 패널 배치 완료':' · 현재 조건으로 배치할 패널이 없습니다.';
 get('buildingStatus').textContent=status;return;}if(correctionSession){roofs[active]=correctedRoof(roofs[active],points);draft=[];editPoint=-1;picking(false);editor();redraw();return;}if(!simpleRing(points))throw Error('모서리 순서가 교차하거나 겹칩니다.');const r={points:points.map(p=>p.slice()),originalPoints:points.map(p=>p.slice()),ridge:ridge.map(p=>p.slice()),type,tiltA:+get('pvTilt').value,tiltB:+get('pvTilt').value,source:'manual',at:new Date().toISOString()};const faces=roofFaces(r);if(type==='gable')r.ridge=[faces[0].points[3],faces[0].points[2]];roofs.push(r);active=roofs.length-1;draft=[];editPoint=-1;picking(false);save();editor();redraw();}
function baseOptions(){const fallback=get('panelPreset').value.split(',').map(Number),width=+(get('pvWidth').value||fallback[0]*1000)/1000,length=+(get('pvLength').value||fallback[1]*1000)/1000;if(!(width>0&&length>0))throw Error('패널 치수를 확인하세요.');return {width,length,watts:+get('pvWatts').value,gap:(structureConfig.enabled||get('pvMode').value==='roof')?Number(get('pvPanelGap').value===''?20:get('pvPanelGap').value)/1000:+get('pvGap').value,setback:+get('pvSetback').value,angle:+get('pvAngle').value,tilt:+get('pvTilt').value};}
let previousZone=null,lastLayoutError='',restoringProject=false;
export const projectRestoring=()=>restoringProject||!!correctionSession||!!manualSession;
const zoneFieldIds=['pvWidth','pvLength','pvWatts','pvPanelGap','pvGap','pvSetback','pvAngle','pvTilt'];
function syncZone(){
 const zone=get('pvMode').value==='roof'?roofs[active]:data;if(!zone)return;
 if(previousZone&&previousZone!==zone){previousZone.structureSettings=structuredClone(structureConfig);previousZone.structureFields=Object.fromEntries(zoneFieldIds.map(id=>[id,get(id).value]));}
 if(previousZone!==zone){
  if(zone.structureSettings){structureConfig={...defaultStructure,...structuredClone(zone.structureSettings)};for(const [id,v]of Object.entries(zone.structureFields||{}))if(get(id))get(id).value=v;}
  else if(previousZone){structureConfig={...structureConfig,tierOverrides:{},exclusions:[]};}
  previousZone=zone;
  for(const input of document.querySelectorAll('#structurePlanner [data-key]')){const v=structureConfig[input.dataset.key];if(v===undefined)continue;if(input.type==='checkbox')input.checked=!!v;else input.value=String(v)}
  const auto=get('mainAutoTiers');if(auto)auto.checked=structureConfig.autoTiers!==false;
 }
 if(structureConfig.railOffset===''||structureConfig.railOffset==null)structureConfig.railOffset=defaultStructure.railOffset;
 if(get('pvMode').value==='roof')structureConfig={...structureConfig,roofTilt:Number(zone.type==='gable'&&zone.activeFace?zone.tiltB:zone.tiltA??0)};
 zone.structureSettings=structuredClone(structureConfig);zone.structureFields=Object.fromEntries(zoneFieldIds.map(id=>[id,get(id).value]));
}
function renderRoofSurface(result=null){const root=get('roofSurfaceDesign');if(!root)return;const roof=get('pvMode').value==='roof'?roofs[active]:null;root.hidden=!roof;
 root.dataset.roofIndex=String(active);window.dispatchEvent(new Event('roof-part-sync'));
 root.dataset.faceIndex=String(roof?.activeFace||0);
 root.dataset.placed=String(!!(roof&&placementReady&&!manualSession&&!correctionSession));
 root.dataset.facePanels='0';
 if(!roof)return;try{const assembly=roofAssembly(roof),faces=assembly.surfaces,horizontal=faces.reduce((a,x)=>a+x.horizontalArea,0),slope=faces.reduce((a,x)=>a+x.slopeArea,0);root.querySelector('[data-area]').textContent='수평 '+f(horizontal)+'㎡ ('+f(horizontal/3.305785)+'평) · 실제 경사면 '+f(slope)+'㎡ ('+f(slope/3.305785)+'평) · 증가 '+f((slope/horizontal-1)*100)+'%';root.querySelector('[data-source]').textContent=roof.source==='api'&&!roof.corrected?(roof.lookupMatch==='spatial-unverified'?'API 필지 겹침 후보 · 주소·실측 미확인':'API 임시 기준 · 실측 미확인'):'사진 보정 기준 · 실측 미확인';root.querySelector('[data-tilt]').value=roof.tiltA??0;root.querySelector('[data-type]').value=roof.type==='gable'?'gable':'flat';root.querySelector('[data-gable]').hidden=roof.type!=='gable';root.querySelector('[data-tilt-b]').value=roof.tiltB??25;root.querySelector('[data-face]').value=String(roof.activeFace||0);root.querySelector('[data-ridge]').value=(roof.ridgeFraction??.5)*100;const fi=roof.activeFace||0,viewResult=result?.mixed?result.zonePlans?.find(z=>z.roofIndex===active&&z.activeRoofFace===fi):result,panels=(viewResult?.panels||[]).filter(p=>viewResult.structure?(viewResult.activeRoofFace??0)===fi:p.roof===active&&p.face===fi);root.dataset.facePanels=String(panels.length);root.querySelector('[data-diagram]').innerHTML=roofDesignViews(assembly,{faceIndex:fi,panels,frame:viewResult?.structure?.frame,yaw:Number(root.querySelector('[data-yaw]').value),obstacles:obstacleOverlay(roof)})+(result?.mixed?'<p>통합 모드 · 선택면 상세와 전체 통합 구조물·발주표는 별도 표시됩니다.</p>':'');}catch(e){root.querySelector('[data-area]').textContent=e.message;root.querySelector('[data-diagram]').replaceChildren();}}
function redraw(){syncZone();renderRoofSurface();send('structure-config-sync',structureConfig);if(data)send('structure-surface',{parcels:ringsOf(data).map(p=>p[0]),buildings:get('pvMode').value==='roof'?roofs.map(r=>r.points):[],selected:get('pvMode').value==='roof'?(roofs[active]?.points||null):null});get('roofTools').hidden=get('pvMode').value!=='roof';if(!data)return;try{const opts=baseOptions();let measures=[];if(get('pvMode').value==='ground'){layout=siteLayout(ringsOf(data),{...opts,mode:'ground'});for(const [j,poly]of ringsOf(data).entries())for(let i=1;i<poly[0].length;i++)measures.push({name:'필지 '+(j+1)+' 변 '+i,horizontal:distance(poly[0][i-1],poly[0][i]),slope:null});}else{layout=empty();layout.faceSummary=[];layout.insets=[];for(const [ri,r]of roofs.entries()){const faces=roofFaces(r);for(const [fi,face]of faces.entries()){const result=(!placementReady||correctionSession||manualSession||structureConfig.enabled||r.confirmed===false)?{panels:[],kw:0,measurements:face.points.map((p,i)=>({name:face.name+' 변 '+(i+1),horizontal:distance(p,face.points[(i+1)%face.points.length]),slope:distance(roofSurface(face).unfolded[i],roofSurface(face).unfolded[(i+1)%face.points.length])}))}:facetLayout({...face,holes:[...(face.holes||[]),...((ri===active?structureConfig:r.structureSettings)?.exclusions||[])]},opts);const inset=insetFacet(face,opts.setback);if(inset.length)layout.insets.push(inset);layout.panels.push(...result.panels.map(p=>({...p,roof:ri,face:fi})));layout.regions.push(face.points);layout.faceSummary.push({name:'건물 '+(ri+1)+' '+face.name,count:result.panels.length,tilt:face.tilt,kw:result.kw});measures.push(...result.measurements.map(m=>({...m,name:'건물 '+(ri+1)+' '+m.name})));}}layout.kw=layout.panels.length*opts.watts/1000;layout.ridges=roofs.filter(r=>r.type==='gable').map(r=>r.ridge);}
if(structureConfig.enabled&&placementReady&&!correctionSession&&!manualSession){const selectedSurface=get('pvMode').value==='roof'?roofs[active]:{points:ringsOf(data)[0]?.[0],holes:ringsOf(data)[0]?.slice(1)||[]};const surface=selectedSurface?{...selectedSurface,axisRetry:restoredAxis.get(selectedSurface),holes:[...confirmedRoofHoles(selectedSurface),...(structureConfig.exclusions||[])]}:null;if(!surface?.points?.length)throw Error('설치할 건물 또는 필지를 선택하세요.');const selectedFace=surface.type==='gable'?roofAssembly(surface):null,faceIndex=surface.activeFace||0,designSurface=selectedFace?{...surface,...selectedFace.faces[faceIndex],type:'flat',holes:surface.holes}:surface,faceCfg=selectedFace?{...structureConfig,roofTilt:Number(selectedFace.faces[faceIndex].tilt),elevation:Number(structureConfig.elevation||0)+selectedFace.offsets[faceIndex]}:structureConfig;const choices=tierPlans(designSurface,opts,{...faceCfg,autoFitRack:!!selectedFace}),best=choices.ranked[0];send('structure-tier-candidates',choices.candidates.map(c=>({...c,recommended:c.tiers===best?.tiers})));if(!best)throw Error('현재 경계·규격·각도·기둥 높이·부재량 한도를 만족하는 단 수가 없습니다. '+(choices.comparisons?.flatMap(c=>c.reasons||[]).slice(0,2).join(' / ')||''));const selected=structureConfig.autoTiers!==false?best.tiers:Number(structureConfig.tiers);if(!choices.plans.has(selected))throw Error(selected+'단 적용 불가: '+(choices.candidates.find(c=>c.tiers===selected)?.reasons?.join(' / ')||'경계·패널 규격을 확인하세요.'));layout=structuredClone(choices.plans.get(selected));if(selectedFace){layout.activeRoofFace=faceIndex;layout.structure.roofFaceName=faceIndex?'B면':'A면';layout.panels=layout.panels.map(p=>({...p,face:faceIndex,roof:active}));layout.ridges=[surface.ridge];layout.faceSummary=layout.faceSummary.map(row=>({...row,name:(faceIndex?'B면':'A면')+' · '+row.name}));}layout.tilt=structureConfig.panelTilt;structureConfig.tiers=selected;if(layout.structure.packing){structureConfig.axis=layout.structure.cfg.axis;structureConfig.moduleOrientation=layout.structure.cfg.moduleOrientation||structureConfig.moduleOrientation;if(choices.autoFit){structureConfig.panelsPerRack=choices.autoFit.rows;layout.autoFit=choices.autoFit;}}syncZone();send('structure-config-sync',structureConfig);send('structure-packing-comparison',{comparisons:choices.comparisons||[],selected:{mode:layout.structure.packing?.mode,axis:layout.structure.cfg.axis,moduleOrientation:layout.structure.cfg.moduleOrientation,tiers:selected}});}if(get('mixedZones')?.checked&&get('pvMode').value==='roof'&&structureConfig.enabled&&placementReady&&!correctionSession&&!manualSession){const results=[];for(const [zi,zone]of roofs.entries()){if(roofs[active]?.ridgeLine&&zi!==active)continue;const base=zi===active?structureConfig:zone.structureSettings;if(!base?.enabled)continue;const fields=zone.structureFields||{},o=zi===active?opts:{...opts,width:Number(fields.pvWidth)/1000||opts.width,length:Number(fields.pvLength)/1000||opts.length,watts:Number(fields.pvWatts)||opts.watts,gap:Number(fields.pvPanelGap||20)/1000,setback:Number(fields.pvSetback??opts.setback)};const assembly=roofAssembly(zone);for(const [fi,face]of assembly.faces.entries()){const isActive=zi===active&&fi===(zone.activeFace||0),saved=zone.faceSettings?.[fi],cfg=isActive?base:{...base,...(saved||{axis:'depth',reverse:!!zone.ridgeLine||!!fi,panelTilt:face.tilt}),tierOverrides:saved?.tierOverrides||{},exclusions:saved?.exclusions||[]};if(!cfg.enabled)continue;const adjusted={...cfg,roofTilt:face.tilt,elevation:Number(cfg.elevation||0)+assembly.offsets[fi]},designSurface={...zone,...face,type:'flat',holes:[...face.holes,...(cfg.exclusions||[])]};const choices=tierPlans(designSurface,o,{...adjusted,autoFitRack:zone.type==='gable'}),n=cfg.autoTiers!==false?choices.ranked[0]?.tiers:Number(cfg.tiers),r=choices.plans.get(n);if(!r)throw Error('건물 '+(zi+1)+' '+face.name+' 배치를 확인하세요.');const result=structuredClone(r);if(choices.autoFit)result.autoFit=choices.autoFit;result.roofIndex=zi;result.activeRoofFace=fi;result.zoneName='건물 '+(zi+1)+' '+face.name;result.panels=result.panels.map(p=>({...p,roof:zi,face:fi}));results.push(result);}}layout=mergeDesigns(results);layout.structure.cfg.cuttingOptions=structureConfig.cuttingOptions;}if(!placementReady||correctionSession||manualSession){layout.panels=[];layout.kw=0;get('stepStatus').textContent='현재 배치 없음 · 설치 영역과 패널 규격을 확인한 뒤 패널 배치를 누르세요.';}layout.roofSurfaces=get('pvMode').value==='roof'?roofs.flatMap((r,ri)=>roofAssembly(r).surfaces.map((model,fi)=>({...model,roof:ri,face:fi,source:r.source,provisional:r.source==='api'&&!r.corrected}))):[];layout.controlPoints=draft.length?draft:(roofs[active]?[...roofs[active].points,...(roofs[active].ridge||[])]:[]);layout.opacity=layout.structure?structureConfig.opacity:Number(get('pvOpacity').value)/100;layout.draft=exclusionDrawing?exclusionDraft:draft;if(draft.length>1)for(let i=1;i<draft.length;i++)measures.push({name:'지정 중 '+i+'–'+(i+1),horizontal:distance(draft[i-1],draft[i]),slope:null});layout.measurements=measures;const selected=get('pvMode').value==='roof'?roofs[active]:null;if(selected?.source==='api'){const d=apiBuildingDimensions(selected);get('apiDimensions').textContent='참고선 기반 치수 · 가로 '+f(d.width)+'m × 세로(수평) '+f(d.depth)+'m · 실제 지붕과 비교하세요.';if(layout.structure)get('apiDimensions').textContent='API 임시 건물선 또는 보정선 기준 · '+layout.structure.blocks.length+'단'+(layout.activeRoofFace===undefined?'':' · '+(layout.activeRoofFace?'B면':'A면'))+' · 패널 각도 '+f(structureConfig.panelTilt)+'° · '+layout.panels.length+'장 / '+f(layout.kw)+'kW';}else get('apiDimensions').textContent=get('pvMode').value==='ground'?'필지 좌표 기준 · 토지 경계 안에 설치합니다.':'API 임시선 또는 사진 보정선을 선택한 뒤 패널 배치를 누르세요.';layout.candidates=get('pvMode').value==='roof'?apiFeatures.map(f=>f.geometry.coordinates[0]):[];layout.inset50mm=[];if(get('showInset50mm').checked){const faces=roofs.length?roofs.flatMap(r=>roofFaces(r)):apiFeatures.map(f=>({points:f.geometry.coordinates[0].slice(0,-1),tilt:0}));for(const face of faces){const inset=insetFacet(face,0.05);if(inset.length)layout.inset50mm.push(inset);}}renderRoofSurface(layout);send('solar-layout',layout);get('opacityValue').textContent=Math.round(layout.opacity*100)+'%';get('measurements').innerHTML=measures.length?'<table><thead><tr><th>거리</th><th>수평 m</th><th>경사면 m</th></tr></thead><tbody>'+measures.map(m=>`<tr><td>${m.name}</td><td>${f(m.horizontal)}</td><td>${m.slope===null?'—':f(m.slope)}</td></tr>`).join('')+'</tbody></table>':'';if(layout.faceSummary?.length)get('measurements').innerHTML='<table><thead><tr><th>지붕면</th><th>경사</th><th>장수</th><th>kW</th></tr></thead><tbody>'+layout.faceSummary.map(r=>`<tr><td>${r.name}</td><td>${f(r.tilt)}°</td><td>${r.count}</td><td>${f(r.kw)}</td></tr>`).join('')+'</tbody></table>'+get('measurements').innerHTML;notice(`${get('pvMode').value==='roof'?'건물 '+roofs.filter(r=>r.confirmed!==false).length+'동':'토지형'} · ${layout.panels.length}장 · ${f(layout.kw)}kW · 안쪽 ${f(opts.setback*100)}cm`);guide();if(placementReady)get('stepStatus').textContent=layout.panels.length?'패널 배치 계산됨 · '+layout.panels.length+'장.':'현재 조건에서 패널이 들어가지 않습니다. 규격·이격·방향을 확인하세요.';return true;}catch(e){lastLayoutError=e.message;layout=empty();send('solar-layout',layout);if(structureConfig.enabled)send('structure-error',e.message);get('apiDimensions').textContent='배치 계산 실패 · '+e.message;get('stepStatus').textContent='배치 계산 실패 · '+e.message;notice(e.message);return false;}}
function addPoint(point){if(!drawing)return;const candidates=[...ringsOf(data).map(p=>p[0]),...apiFeatures.map(f=>f.geometry.coordinates[0]),...roofs.map(r=>r.points)],snapped=!manualSession&&!correctionSession&&get('precisionSnap').checked?snapPoint(point,candidates):{point,kind:'직접 지정',adjustment:0};point=snapped.point;if(editPoint>=0){if(correctionSession)correctionSession.history.push(structuredClone(roofs[active]));const r=roofs[active],copy=structuredClone(r);if(editPoint<copy.points.length)copy.points[editPoint]=point;else copy.ridge[editPoint-copy.points.length]=point;try{const faces=roofFaces(copy);if(copy.type==='gable')copy.ridge=copy.ridgeLine?splitRoofOutline(copy.points,copy.ridgeLine).ridge:[faces[0].points[3],faces[0].points[2]];roofs[active]=copy;editPoint=-1;picking(false);save();editor();redraw()}catch(e){notice(e.message)}return}if((manualSession||correctionSession)&&draft.length>=3&&distance(point,draft[0])<.01)return;if(draft.at(-1)&&distance(point,draft.at(-1))<.01){notice('직전 점과 겹칩니다. 지도를 이동하세요.');return}draft.push(point);if(manualSession){redraw();get('manualRoofStatus').textContent=draft.length+'점 지정 · 다음 모서리를 누르거나 마지막 점에서 더블클릭';return;}if(correctionSession){redraw();get('correctionStatus').textContent=draft.length+'점 · 보정 적용으로 완료';return;}const method=get('roofMethod').value;try{if(method==='four'&&draft.length===4){commit(draft);return}if(method==='gable'&&draft.length===6){commit(draft.slice(0,4),'gable',draft.slice(4));return}}catch(e){draft.pop();notice(e.message);guide();return}redraw();get('precisionReadout').textContent=snapped.kind+(snapped.adjustment?' · 조정 '+f(snapped.adjustment*100)+'cm':'')+' / '+draft.length+'점 확정';}
window.addEventListener('parcel-plan',({detail})=>{ridgeDraft=null;pendingRidge=null;send('site-roof-picking',false);if(manualSession)cancelManualRoof();cancelCorrection();queryRevision++;detectRevision++;photoReady=false;angleReady=false;placementReady=false;get('roofDetect').disabled=true;photoRequest++;get('photoEdit').disabled=false;get('photoEditStatus').textContent='확대 사진 편집을 눌러 200% 사진을 준비하세요.';previousZone=null;data=detail;key=JSON.stringify(detail.features.map(f=>f.pnu||f.geometry));apiFeatures=[];hasQueried=false;get('buildingList').replaceChildren();get('buildingStatus').textContent='건물형은 사진에서 처마 4점 또는 처마·용마루 6점을 지정하세요.';try{const saved=JSON.parse(localStorage.getItem('roof-precision:'+key)||'null'),old=JSON.parse(localStorage.getItem('roof-boundary:'+key)||'[]');roofs=saved||old.filter(simpleRing).map(points=>({points,type:'flat',ridge:[],tiltA:20,tiltB:20,source:'manual'}));roofs=roofs.filter(r=>r.confirmed===true&&(r.source==='manual'||r.source==='photo-auto'||(r.source==='api'&&r.apiKey&&r.originalPoints)))}catch{roofs=[]}draft=[];active=0;editPoint=-1;picking(false);editor();queueMicrotask(()=>{redraw();})});
window.addEventListener('parcel-plan-clear',()=>{ridgeDraft=null;pendingRidge=null;send('site-roof-picking',false);if(manualSession)cancelManualRoof();cancelCorrection();queryRevision++;detectRevision++;photoReady=false;angleReady=false;placementReady=false;photoRequest++;data=null;draft=[];roofs=[];renderRoofSurface();apiFeatures=[];hasQueried=false;active=0;proposalCandidates=[];get('buildingLookup').disabled=false;structureConfig={...structureConfig,solarStudySettings:undefined,assemblyReviewInputs:undefined,assemblyExternalResult:undefined,tierOverrides:undefined,exclusions:[]};get('buildingList').replaceChildren();get('roofCandidates').replaceChildren();get('stepStatus').textContent='현재 배치 없음 · 주소 조회 후 건물을 선택하세요.';get('apiDimensions').textContent='';get('buildingStatus').textContent='주소 조회 후 건물을 선택하세요.';picking(false);send('structure-tier-candidates',[]);send('structure-surface',{parcels:[],buildings:[],selected:null});send('solar-layout',empty());get('measurements').innerHTML='';editor();notice('지번을 조회하세요.')});
window.addEventListener('site-map-outline-finish',()=>{
 if(drawing&&!exclusionDrawing&&editPoint<0&&(manualSession||correctionSession))get('roofFinish').click();
});
window.addEventListener('site-map-cursor',({detail})=>{cursor=detail;if(drawing)get('precisionReadout').textContent='십자선 X '+f(detail[0])+' / Y '+f(detail[1])+'m · 좌표 표시 단위이며 정확도 보증값이 아닙니다.'});window.addEventListener('site-map-point',({detail})=>{if(ridgeDraft){
 ridgeDraft.push(detail);
 if(ridgeDraft.length===1){sr('ridge-status').textContent='용마루 끝점 한 곳을 더 찍으세요.';return;}
 try{splitRoofOutline(roofs[active].points,ridgeDraft);pendingRidge={roof:roofs[active],line:ridgeDraft};sr('ridge-status').textContent='용마루 두 점 지정 완료 · 두 면의 경사를 입력하고 적용하세요.';}
 catch(e){sr('ridge-status').textContent=e.message;}
 ridgeDraft=null;send('site-roof-picking',false);roofSurfaceDesign.scrollIntoView({block:'nearest'});
 }else if(exclusionDrawing){exclusionDraft.push(detail);redraw();}else addPoint(detail)});
get('precisionUndo').onclick=get('roofUndo').onclick=()=>{draft.pop();redraw()};get('roofDraw').onclick=()=>{if(!data){notice('지번을 먼저 조회하세요.');return}draft=[];editPoint=-1;picking(true);guide();send('site-map-center-request',null);get('parcelBaseMap').scrollIntoView({block:'start',behavior:'smooth'})};get('roofFinish').onclick=()=>{if(correctionSession){get('correctionApply').click();return;}if(manualSession){try{commit(draft);}catch(e){get('manualRoofStatus').textContent=e.message;}return;}if(!drawing){redraw();return}try{if(get('roofMethod').value==='gable'){if(draft.length!==6)throw Error('처마 4점, 용마루 2점을 확정하세요.');commit(draft.slice(0,4),'gable',draft.slice(4))}else {if(get('roofMethod').value==='four'&&draft.length!==4)throw Error('처마 모서리 4점을 지정하세요.');commit(draft)}}catch(e){notice(e.message)}};get('roofCancel').onclick=()=>{if(correctionSession){get('correctionCancel').click();return;}if(manualSession){cancelManualRoof();return;}draft=[];editPoint=-1;picking(false);redraw()};get('roofMethod').onchange=()=>{const r=roofs[active];if(r&&r.confirmed===false){r.type=get('roofMethod').value==='gable'?'gable':'flat';r.ridge=r.type==='gable'?[[ (r.points[0][0]+r.points[3][0])/2,(r.points[0][1]+r.points[3][1])/2],[(r.points[1][0]+r.points[2][0])/2,(r.points[1][1]+r.points[2][1])/2]]:[];picking(false);editor();redraw();return}draft=[];editPoint=-1;picking(false);guide()};get('pvMode').onchange=()=>{placementReady=false;if(manualSession)cancelManualRoof();cancelCorrection();draft=[];editPoint=-1;picking(false);get('pvSetback').value=.5;redraw();};for(const id of ['pvWatts','pvTilt','pvGap','pvSetback','pvWidth','pvLength','pvPanelGap','panelPreset'])get(id).addEventListener('change',redraw);for(const id of ['pvAngle','pvAngleSlider'])get(id).oninput=e=>{get(id==='pvAngle'?'pvAngleSlider':'pvAngle').value=e.target.value;redraw()};get('pvOpacity').oninput=redraw;get('pvExport').onclick=()=>{if(!layout?.panels.length){notice('패널 배치를 먼저 만드세요.');return}send('solar-photo-export',{mode:layout.mode,count:layout.panels.length,kw:layout.kw})};

function applyBoundaryChecks(){const land=get('showLandBoundary').checked,building=get('showBuildingBoundary').checked;document.body.classList.toggle('hide-land-lines',!land);send('site-boundary-visibility',{land,building});}
get('showInset50mm').onchange=redraw;get('showLandBoundary').onchange=applyBoundaryChecks;get('showBuildingBoundary').onchange=applyBoundaryChecks;window.addEventListener('site-land-visibility',({detail})=>{get('showLandBoundary').checked=detail;document.body.classList.toggle('hide-land-lines',!detail)});applyBoundaryChecks();

// Keep only the address, satellite work area and solar layout visible.
const focusStyle=document.createElement('style');focusStyle.textContent=`#result>h2,#gridSettings,#result>.source-info,#parcelDrawing,#pointStatus,#result>h3,#result>.table-wrap,#result>p:not(#testWarning),#coordinateTable,#result>.work,#reportControls,#report,#solarProposal,#baseMapLocate,#mapOptions,#baseMapGpsStatus,#baseMapPrecisionStatus{display:none!important}#pvDesign{border:0;margin:0;padding:0}#pvDesign h2{font-size:20px}#pvDesign input,#pvDesign select{min-height:44px}#pvDesign table{font-size:13px}#pvDesign button{min-height:44px}#parcelBaseMap>summary{font-size:18px}#baseMapViewport{touch-action:none}#result{padding:12px}`;document.body.append(focusStyle);

function startDetection(){if(!photoReady){notice('확대 사진 편집을 먼저 누르세요.');return}if(!data){notice('주소를 먼저 검색하세요.');return}const revision=++detectRevision;get('roofDetectStatus').textContent='항공사진의 색상과 외곽을 분석하고 있습니다…';get('roofDetect').disabled=true;send('site-roof-detect',{revision});}
function stageProposal(index){const candidate=proposalCandidates[index];if(!candidate)return;angleReady=false;placementReady=false;roofs=roofs.filter(r=>r.confirmed!==false);const points=candidate.points.map(p=>p.slice()),gable=get('roofMethod').value==='gable';const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];roofs.push({points,originalPoints:points.map(p=>p.slice()),ridge:gable?[midpoint(points[3],points[0]),midpoint(points[1],points[2])]:[],type:gable?'gable':'flat',tiltA:+get('pvTilt').value,tiltB:+get('pvTilt').value,source:'photo-auto',confirmed:false});active=roofs.length-1;picking(false);editor();redraw();get('roofDetectStatus').textContent='후보 '+(index+1)+(candidate.buildingMatch?' · 선택 건물과 겹침 '+Math.round(candidate.buildingMatch.coverage*100)+'%'+(candidate.buildingMatch.partial?' · 건물 일부만 포함하므로 처마 전체를 조정하세요.':''):'')+'을 빨간 선으로 제안했습니다. 처마 4점은 영상 분석 결과이며 용마루 2점은 중앙 추정입니다. 사진과 다르면 아래 점 수정으로 조정한 뒤 확인하세요.';get('parcelBaseMap').scrollIntoView({block:'start',behavior:'smooth'});}
get('roofDetect').onclick=startDetection;
get('roofAccept').onclick=()=>{if(correctionSession){get('correctionApply').click();return;}const r=roofs[active];if(!r)return;if(r.source==='api'){get('roofDetectStatus').textContent='API 임시선은 사진과 대조하고 건물 보정을 적용하세요.';return}r.confirmed=true;save();editor();get('applyLayout').click();get('roofDetectStatus').textContent=layout?.panels?.length?'처마선 확정 · 안쪽 '+f(+get('pvSetback').value*100)+'cm · '+layout.panels.length+'장 / '+f(layout.kw)+'kW · 실측 전 시나리오':'처마선 확정 · 현재 조건의 배치 결과를 확인하세요.'};
window.addEventListener('site-roof-proposals',({detail})=>{if(detail.revision!==detectRevision)return;get('roofDetect').disabled=false;get('roofCandidates').replaceChildren();proposalCandidates=detail.proposals||[];if(detail.error||!proposalCandidates.length){get('roofDetectStatus').textContent=detail.error||'선택 건물과 위치·크기가 맞는 처마선 후보가 없습니다. 작은 조각·주변 건물 후보는 제외했습니다. 위성에서 건물선 지정을 눌러 처마 모서리를 직접 지정하거나 건물 보정으로 조정하세요.';return}proposalCandidates.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.textContent='처마 후보 '+(i+1)+(c.buildingMatch?' · 건물 겹침 '+Math.round(c.buildingMatch.coverage*100)+'%'+(c.buildingMatch.partial?' · 일부 영역':''):'');b.onclick=()=>stageProposal(i);get('roofCandidates').append(b)});stageProposal(0)});

// Only explicit correction mode accepts vertex drag events.
window.addEventListener('site-roof-control-move',({detail})=>{const r=roofs[active];if(!r||drawing)return;if(!correctionSession)return;const copy=structuredClone(r),i=detail.index,p=detail.point;if(i<copy.points.length){const old=copy.points[i];copy.points[i]=p;if(copy.type==='gable'){const j=(i===0||i===3)?0:1;copy.ridge[j]=[copy.ridge[j][0]+(p[0]-old[0])/2,copy.ridge[j][1]+(p[1]-old[1])/2]}}else if(copy.ridge[i-copy.points.length])copy.ridge[i-copy.points.length]=p;else return;try{const faces=roofFaces(copy);if(copy.type==='gable')copy.ridge=copy.ridgeLine?splitRoofOutline(copy.points,copy.ridgeLine).ridge:[faces[0].points[3],faces[0].points[2]];roofs[active]=copy;if(detail.final){save();editor()}redraw()}catch(error){if(detail.final)notice(error.message)}});

get('photoEdit').onclick=()=>{if(!data){notice('주소를 먼저 검색하세요.');return}photoReady=false;angleReady=false;placementReady=false;get('photoEdit').disabled=true;get('photoEditStatus').textContent='200% 확대 항공 타일을 합성하고 분석 자료를 준비합니다…';redraw();send('site-photo-edit',{revision:++photoRequest})};
window.addEventListener('site-photo-ready',({detail})=>{if(detail.revision!==photoRequest)return;get('photoEdit').disabled=false;photoReady=!!detail.ok;get('roofDetect').disabled=!photoReady;get('photoEditStatus').textContent=detail.error||'200% 확대 사진 준비 완료 · 2000×1520px. 4점 또는 6점을 고른 뒤 처마선 찾기를 누르세요. 원본 항공영상보다 새로운 세부 정보가 생기는 것은 아닙니다.';get('stepStatus').textContent=photoReady?'처마선 점 개수를 선택하고 처마선 찾기를 누르세요.':'확대 사진 준비를 다시 시도하세요.';if(automaticRoofRequest===detail.revision){automaticRoofRequest=null;if(photoReady)startDetection();else get('stepStatus').textContent='사진 준비 실패 · 다시 시도하거나 위성에서 건물선 지정을 사용하세요.'}});
function applyLayoutAngles(){
 if(correctionSession||manualSession){notice('건물선 보정을 완료한 뒤 각도를 적용하세요.');return false;}
 const tilt=Number(get('pvTilt').value),angle=Number(get('pvAngle').value);
 if(!Number.isFinite(tilt)||tilt<0||tilt>60||!Number.isFinite(angle)){notice('경사는 0~60도, 방향은 숫자로 지정하세요.');return false}
 structureConfig={...structureConfig,panelTilt:tilt};send('structure-config-sync',structureConfig);
 angleReady=true;save();editor();if(redraw()===false)return false;
 get('stepStatus').textContent='경사 '+tilt+'° · 방향 보정 '+angle+'° 적용'+(placementReady?' · '+layout.panels.length+'장으로 재계산했습니다.':' · 패널 배치를 누르세요.');return true;
}
get('applyAngle').onclick=()=>{if(!data){notice('주소를 검색한 뒤 위성사진에서 건물선을 확정하세요.');return}angleControls.hidden=false;get('applyAngle').setAttribute('aria-expanded','true');applyLayoutAngles();};
get('applyLayout').onclick=()=>{
 if(correctionSession||manualSession){notice('건물선 보정 적용 후 배치하세요.');return;}
 if(!data){notice('주소를 검색한 뒤 위성사진에서 건물선을 확정하세요.');return}
 if(get('pvMode').value==='roof'&&(!roofs[active]||roofs[active].confirmed===false)){notice('위성사진에서 실제 건물선을 지정하거나 사진 후보를 선택해 확인하세요.');get('roofTools').scrollIntoView({block:'nearest'});return}
 if(!get('pvSetback').checkValidity()||!Number.isFinite(+get('pvSetback').value)||get('pvSetback').value===''){notice('안쪽 이격을 0 이상 숫자로 입력하세요.');return;}
 placementReady=true;if(!applyLayoutAngles()){placementReady=false;return}
 get('stepStatus').textContent=layout.panels.length?'패널 배치 완료 · '+layout.panels.length+'장. 각도 적용에서 경사·방향을 조정하세요.':'현재 조건에서 패널이 들어가지 않습니다. 규격·이격·방향을 확인하세요.';
};
for(const id of ['pvWidth','pvLength','pvPanelGap','pvSetback','pvWatts','pvGap'])get(id).addEventListener('input',()=>{if(!data)return;placementReady=false;redraw();get('stepStatus').textContent='패널 조건이 변경됐습니다. 패널 배치를 눌러 수량·부재·체결부를 다시 계산하세요.'});
get('pvTilt').addEventListener('input',()=>{if(data)applyLayoutAngles();});

get('buildingLookup').onclick=async()=>{if(!data || (get('query').value.trim() && data.query!==get('query').value.trim() && !data.features.some(feature=>feature.address===get('query').value.trim()))){
 const address=get('query').value.trim();
 const siteRevision=++queryRevision;
 if(!address){get('buildingStatus').textContent='상단에 건물의 지번 주소를 입력한 뒤 건물 좌표 불러오기를 누르세요.';get('query').focus();return}
 get('buildingLookup').disabled=true;
 get('buildingStatus').textContent='입력한 주소의 건물 좌표를 준비하고 있습니다…';
 try{const site=await resolveSite(address);if(siteRevision!==queryRevision||address!==get('query').value.trim())return;if(!site)throw Error('해당 주소의 좌표를 찾지 못했습니다. 건물의 지번 주소를 확인하세요.');send('building-coordinate-site',site);if(!data)throw Error('설계 화면에 좌표를 표시하지 못했습니다.');}
 catch(error){if(siteRevision===queryRevision)get('buildingStatus').textContent='건물 좌표 조회 실패: '+error.message;return}
 finally{if(siteRevision===queryRevision)get('buildingLookup').disabled=false}
}const revision=++queryRevision;get('buildingLookup').disabled=true;get('buildingStatus').textContent='건물용 키로 서울 중계 서버에서 건물 도형을 조회합니다…';try{const points=ringsOf(data).flat(2).map(geographic),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),bounds=[Math.min(...xs)-.00005,Math.min(...ys)-.00005,Math.max(...xs)+.00005,Math.max(...ys)+.00005],result=await request('buildings',{bounds});if(revision!==queryRevision)return;const collection=result?.result?.featureCollection;roofs=roofs.filter(r=>r.confirmed===true&&(r.source==='manual'||r.source==='photo-auto'||(r.source==='api'&&r.apiKey&&r.originalPoints)));active=Math.min(active,Math.max(0,roofs.length-1));placementReady=false;angleReady=false;editor();apiFeatures=(collection?.features||[]).flatMap(f=>f.geometry?.type==='MultiPolygon'?f.geometry.coordinates.map(p=>({...f,geometry:{type:'Polygon',coordinates:p}})):[f]).filter(f=>f.geometry?.type==='Polygon'&&f.geometry.coordinates?.[0]?.length>=4).map(f=>({...f,geometry:{...f.geometry,coordinates:f.geometry.coordinates.map(r=>r.map(([x,y])=>Math.abs(x)<=180&&Math.abs(y)<=90?projectedFromWorld([(x+180)/360,(1-Math.asinh(Math.tan(y*Math.PI/180))/Math.PI)/2]):[x,y]))}}));const diagnostic=buildingLookupDiagnostics({...data,query:get('query').value.trim()},apiFeatures);apiFeatures=diagnostic.features;renderApiBuildingList();get('buildingStatus').textContent='API 반환 '+diagnostic.returned+'개 · 주소 일치 '+diagnostic.exact+'개 · 필지 겹침(주소 미확인) '+diagnostic.spatial+'개 · 그 외 '+diagnostic.rejected+'개. '+(diagnostic.exact?'주소 일치 건물을 선택하세요.':diagnostic.roadParcel?'입력 주소는 도로 필지입니다. 겹친 주변 건물을 대상 건물로 표시하지 않습니다. 건물의 도로명주소·대지 지번으로 다시 조회하거나 위성에서 건물선을 지정하세요.':diagnostic.spatial?'필지 겹침 후보만 표시합니다. 위성사진과 대조한 후 임시선으로 선택하세요.':'일치 건물 없음 · 사진에서 실제 외곽을 지정하세요.');redraw()}catch(error){if(revision===queryRevision)get('buildingStatus').textContent='건물 API 오류: '+error.message}finally{if(revision===queryRevision)get('buildingLookup').disabled=false}};

get('tapFinish').onclick=()=>get('roofFinish').onclick();get('tapCancel').onclick=()=>get('roofCancel').onclick();
const manualTools=document.createElement('details');manualTools.id='manualRoofTools';manualTools.innerHTML='<summary>직접 외곽 지정 · 필요한 경우만</summary>';const manualRow=get('roofDraw').closest('.work');manualRow.before(manualTools);manualTools.append(manualRow);
const cleanStyle=document.createElement('style');cleanStyle.textContent=`
#precisionCrosshair{display:none!important}#precisionControls{position:relative;bottom:auto;padding:6px;margin:4px 0;border:1px solid #d4e2dc;border-radius:8px}#precisionControls .work{display:flex;gap:5px;align-items:center;flex-wrap:wrap}#precisionControls button{width:auto;min-width:0;min-height:36px;padding:6px 10px;font-size:13px}#precisionControls p,#precisionControls label{font-size:13px;margin:4px 0}#precisionControls input[type=checkbox]{width:18px;height:18px}
#baseMapControls{gap:4px;padding:4px;max-width:calc(100% - 8px)}#baseMapControls>button{width:auto;min-width:32px;min-height:34px;padding:4px 7px;font-size:13px}#baseMapControls>select{min-height:34px;padding:4px;font-size:13px;max-width:78px}.design-toolbar{gap:4px}.design-toolbar select{min-height:36px;font-size:13px}.design-toolbar button{min-height:36px;font-size:13px;padding:5px 8px}#roofTools button{font-size:13px;padding:7px 10px;min-height:36px}#roofTools select{font-size:13px;min-height:36px;width:100%}#roofList,#buildingList,#roofCandidates{display:flex;gap:5px;flex-wrap:wrap}#manualRoofTools{margin:8px 0}#manualRoofTools summary{font-size:13px;color:#4f6b60}#roofGuide{display:none}#roofPickStatus:empty{display:none}#baseMapViewport{height:70dvh!important;min-height:360px}#pvDesign p{font-size:13px}#roofEditor p{margin:5px 0}#roofEditor{padding:8px}#baseMapViewport .background-tiles{pointer-events:none}
`;document.body.append(cleanStyle);

const balanced=document.createElement('style');balanced.textContent=`
.design-toolbar{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:6px 0 8px}.design-toolbar>label{grid-column:1/-1;min-width:0;width:100%}.design-toolbar select{width:100%;min-height:38px;font-size:13px}.design-toolbar>button{width:100%;min-width:0;min-height:40px;padding:7px 6px;font-size:13px;line-height:1.25}.design-toolbar #buildingLookup{background:#075e4e;font-weight:750;border:1px solid #064b3e}.design-toolbar #photoEdit{background:#edf5f2;color:#164a3b;border:1px solid #b5cdc3}.building-results{margin:6px 0 0}.building-results p{font-size:13px;line-height:1.4;margin:5px 0}.building-results p:empty{display:none}.building-results #buildingList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.building-results #buildingList:empty{display:none}.building-results button{font-size:13px;min-height:36px;padding:5px 6px}#roofTools{padding:6px 0}#roofTools>label{margin:4px 0;font-size:13px}#designSettings{margin-top:8px}#parcelBaseMap.expanded-design .building-results{max-height:100px;overflow:auto}@media(min-width:900px){.design-toolbar{grid-template-columns:minmax(170px,1fr) repeat(4,minmax(110px,1fr))}.design-toolbar>label{grid-column:auto}}
`;document.body.append(balanced);
const apiLoad=get('buildingLookup').onclick;get('buildingLookup').onclick=()=>{if(get('pvMode').value!=='roof'){get('pvMode').value='roof';get('pvMode').onchange()}return apiLoad()};

// An always-visible entry point; loading coordinates does not require a prior search click.
const coordinateLoad=document.createElement('button');coordinateLoad.type='button';coordinateLoad.id='loadBuildingCoordinates';coordinateLoad.textContent='건물 좌표 불러오기';
const coordinateStatus=document.createElement('p');coordinateStatus.setAttribute('role','status');coordinateStatus.hidden=true;
coordinateLoad.hidden=true;get('search').after(coordinateLoad,coordinateStatus);
coordinateLoad.onclick=async()=>{coordinateLoad.disabled=true;coordinateStatus.hidden=false;coordinateStatus.textContent='건물 좌표를 불러오는 중입니다…';try{await get('buildingLookup').onclick();coordinateStatus.textContent=get('buildingStatus').textContent;if(apiFeatures.length)get('parcelBaseMap').scrollIntoView({block:'start',behavior:'smooth'});}catch(error){coordinateStatus.textContent='건물 좌표 조회 실패: '+error.message;}finally{coordinateLoad.disabled=false}};

const roofSurfaceDesign=document.createElement('section');roofSurfaceDesign.id='roofSurfaceDesign';roofSurfaceDesign.hidden=true;roofSurfaceDesign.innerHTML='<h3>지붕 모양과 실제 경사</h3><p data-source></p><label>지붕 유형 <select data-type><option value="flat">단일 지붕면</option><option value="gable">박공지붕 (두 경사면)</option></select></label> <label>지붕 경사각 ° (패널 각도와 별도) <input data-tilt type="number" min="-45" max="45" step="0.1" value="0"></label> <span data-gable hidden><label>B면 경사 ° <input data-tilt-b type="number" min="0.1" max="45" step="0.1" value="25"></label> <label>용마루 위치 % (A면 처마부터) <input data-ridge type="number" min="3" max="97" value="50"></label> <button type="button" data-pick-ridge>지도에서 용마루 두 점 지정</button> <span data-ridge-status role="status"></span> <label>구조물 설계면 <select data-face><option value="0">A면</option><option value="1">B면</option></select></label></span> <button type="button" data-apply>지붕 경사 적용</button><p data-area></p><label>3D 화면 회전 <select data-yaw><option value="45">45°</option><option value="0">0°</option><option value="90">90°</option><option value="135">135°</option><option value="180">180°</option><option value="225">225°</option><option value="270">270°</option><option value="315">315°</option></select></label><div data-diagram></div><p>경사 방향은 첫 기준선에 직각입니다. 박공지붕은 용마루를 공유하고 A/B면을 각각 배치합니다. 경사 차이에 따른 처마 높이는 계산 가정이며 실측 확인이 필요합니다. 복합지붕은 독립 지붕면을 추가해 설계합니다.</p>';get('parcelBaseMap').after(roofSurfaceDesign);const sr=k=>roofSurfaceDesign.querySelector('[data-'+k+']');
sr('pick-ridge').onclick=()=>{
 if(!roofs[active]||drawing||manualSession||correctionSession||exclusionDrawing)return;
 if(ridgeDraft){ridgeDraft=null;send('site-roof-picking',false);sr('ridge-status').textContent='용마루 지정 취소';return;}
 ridgeDraft=[];pendingRidge=null;sr('ridge-status').textContent='지도에서 용마루 시작점과 끝점을 찍으세요. 이 버튼을 다시 누르면 취소됩니다.';
 send('site-roof-picking',{on:true,crosshair:false,immediate:true});get('baseMapViewport').scrollIntoView({block:'center'});
};
sr('type').onchange=()=>{sr('gable').hidden=sr('type').value!=='gable';if(sr('type').value==='gable'&&Number(sr('tilt').value)<=0)sr('tilt').value=25;};
sr('face').onchange=()=>{const r=roofs[active];if(!r||r.type!=='gable'||correctionSession||manualSession)return;const old=r.activeFace||0;r.faceSettings=r.faceSettings||{};r.faceSettings[old]=structuredClone(structureConfig);r.activeFace=Number(sr('face').value);structureConfig={...structureConfig,...(r.faceSettings[r.activeFace]||{axis:'depth',reverse:!!r.ridgeLine||!!r.activeFace,panelTilt:r.activeFace?r.tiltB:r.tiltA}),tierOverrides:r.faceSettings[r.activeFace]?.tierOverrides||{},roofTilt:r.activeFace?r.tiltB:r.tiltA};get('pvTilt').value=String(structureConfig.panelTilt);placementReady=!!r.ridgeLine;save();redraw();};
sr('apply').onclick=()=>{const roof=roofs[active],n=Number(sr('tilt').value);if(ridgeDraft)return notice('용마루 두 점 지정을 완료하세요.');if(!roof||correctionSession||manualSession||!Number.isFinite(n)||Math.abs(n)>45)return notice('지붕 경사는 -45~45°로 입력하세요.');try{let next;if(sr('type').value==='gable'){const line=pendingRidge?.roof===roof?pendingRidge.line:roof.ridgeLine,tiltB=Number(sr('tilt-b').value);
 if(line){const {ridge}=splitRoofOutline(roof.points,line);next={...roof,type:'gable',ridgeLine:line,ridge,tiltA:n,tiltB};}
 else next=gableFromOutline(roof,Number(sr('ridge').value)/100,n,tiltB);
 next.activeFace=Number(sr('face').value);next.ridgeFraction=Number(sr('ridge').value)/100;}else next={...roof,type:'flat',ridge:[],ridgeLine:undefined,activeFace:0,tiltA:n,tiltB:n};roofAssembly(next);roofs[active]=next;previousZone=next;pendingRidge=null;if(next.ridgeLine){
   next.faceSettings=Object.fromEntries(Object.entries(next.faceSettings||{}).map(([i,settings])=>{
    const {panelAzimuth,...rest}=settings;
    return [i,{...rest,axis:'depth',reverse:true,panelTilt:i==='0'?next.tiltA:next.tiltB}];
   }));
   const {panelAzimuth,...rest}=structureConfig;structureConfig=rest;
  }structureConfig={...structureConfig,...(next.type==='gable'?{axis:'depth',reverse:!!next.ridgeLine||!!next.activeFace,panelTilt:next.activeFace?next.tiltB:next.tiltA}:{}),roofTilt:next.activeFace?next.tiltB:next.tiltA};get('pvTilt').value=String(structureConfig.panelTilt);placementReady=!!next.ridgeLine;get('mixedZones').checked=!!next.ridgeLine||get('mixedZones').checked;save();editor();
 if(redraw()===false&&next.ridgeLine){placementReady=false;const error=lastLayoutError;redraw();sr('ridge-status').textContent='두 면 저장 완료 · 배치 조건 확인: '+error;}
 else sr('ridge-status').textContent=next.ridgeLine?'용마루와 두 면 경사 적용 완료':'';
 }catch(e){sr('area').textContent=e.message;}};
const apiDimensions=document.createElement('p');apiDimensions.id='apiDimensions';apiDimensions.setAttribute('role','status');apiDimensions.style.cssText='font-size:14px;font-weight:650;margin:6px 0';apiDimensions.textContent='API 건물선을 임시 설계에 사용하고 위성사진에서 보정할 수 있습니다.';apiResults.prepend(apiDimensions);
get('pvMode').querySelector('option[value="roof"]').textContent='건물형 · API 임시선 / 사진 보정';
function renderApiBuildingList(){get('buildingList').replaceChildren();apiFeatures.forEach((feature,i)=>{const b=document.createElement('button');b.type='button';b.textContent='건물 '+(i+1)+' · '+([feature.properties?.rd_nm,feature.properties?.buld_no].filter(Boolean).join(' ')||'API 외곽')+(feature.lookupMatch==='spatial-unverified'?' · 주소 미확인':'');b.title='건물 관리번호: '+(feature.properties?.bd_mgt_sn||'미제공')+' · '+(feature.lookupMatch==='spatial-unverified'?'필지와 겹치나 주소 불일치':'주소 일치');b.onclick=()=>selectApiRoof(i);get('buildingList').append(b)});}
function selectApiRoof(i){if(correctionSession||manualSession||!apiFeatures[i])return;try{const feature=apiFeatures[i],id=buildingCorrectionKey(feature),existing=roofs.findIndex(r=>r.apiKey===id);if(existing>=0)active=existing;else{const roof=loadRoofCorrection(localStorage,id,apiBuildingRoof(feature,0));roof.lookupMatch=feature.lookupMatch||'exact';roof.holes=(feature.geometry.coordinates.slice(1)||[]).map(r=>distance(r[0],r.at(-1))<.01?r.slice(0,-1):r);roof.tiltA=0;roof.tiltB=0;roof.structureSettings={...structureConfig,roofTilt:0,exclusions:[],tierOverrides:{}};roofs.push(roof);active=roofs.length-1;}placementReady=false;angleReady=false;save();editor();redraw();get('buildingStatus').textContent='API 건물 '+(i+1)+(feature.lookupMatch==='spatial-unverified'?' · 주소 미확인 후보':'')+' 임시 설계선 적용 · 위성사진과 대조하고 필요하면 건물 보정을 하세요.';queueMicrotask(()=>startRoofAnalysis(false));}catch(e){notice(e.message);}}
window.addEventListener('site-building-select',({detail})=>selectApiRoof(detail));

// Keep the entire placement task next to the live aerial image.
const workDock=document.createElement('div');workDock.id='placementDock';mapPanel.querySelector('summary').after(workDock);
workDock.append(topbar);
const compactFields=document.createElement('div');compactFields.className='placement-fields';
for(const [id,label]of [['pvWidth','가로 mm'],['pvLength','세로 mm'],['pvWatts','출력 W'],['pvPanelGap','패널 간격 mm'],['pvTilt','경사 °'],['pvAngle','방향 °'],['pvSetback','이격 m']]){const input=get(id),field=input.closest('label');field.firstChild.textContent=label;compactFields.append(field);}
const panelChoice=document.createElement('label');panelChoice.textContent='패널 규격 선택 ';const panelSelect=document.createElement('select');panelSelect.id='designPanelChoice';panelSelect.setAttribute('aria-label','설계 패널 규격');for(const [v,t]of [['','직접 입력'],['1304,2384,730','1304×2384mm · 730W 입력안'],['1303,2384,730','1303×2384mm · 730W 입력안']])panelSelect.add(new Option(t,v));panelChoice.append(panelSelect);compactFields.prepend(panelChoice);panelSelect.onchange=()=>{if(!panelSelect.value)return;const [w,l,p]=panelSelect.value.split(',');get('pvWidth').value=w;get('pvLength').value=l;get('pvWatts').value=p;get('pvWidth').dispatchEvent(new Event('input'));};compactFields.append(get('pvAngleSlider'));workDock.append(compactFields,insetToggle,get('buildingList'),apiDimensions,get('pvStats'),get('stepStatus'));
angleControls.remove();
get('applyAngle').setAttribute('aria-controls','placementDock');
get('applyAngle').onclick=()=>{if(!data){notice('주소를 검색한 뒤 위성사진에서 건물선을 확정하세요.');return}applyLayoutAngles();get('pvTilt').focus({preventScroll:true});};
// Recalculate in place as dimensions and spacing are adjusted.

const more=document.createElement('details');more.id='layoutMore';more.innerHTML='<summary>상세 설정 · 거리표 · 저장</summary>';host.before(more);more.append(host,get('measurements'));
const parcelMore=document.createElement('details');parcelMore.id='parcelMore';parcelMore.innerHTML='<summary>원본 필지 자료</summary>';get('result').before(parcelMore);parcelMore.append(get('result'));
// The live map must never remain inside the collapsed original-data section.
parcelMore.before(mapPanel,roofSurfaceDesign,more);mapPanel.open=true;

get('photoEditStatus').hidden=true;coordinateLoad.hidden=true;coordinateStatus.hidden=true;
for(const id of ['baseMapGpsStatus','baseMapPrecisionStatus'])get(id).hidden=true;
const compactStyle=document.createElement('style');compactStyle.textContent=`
#placementDock{position:relative;z-index:25;background:#fff;padding:5px 0;border-bottom:1px solid #c7dbd1}
#placementDock .design-toolbar{display:flex!important;flex-wrap:wrap;gap:5px;margin:0 0 5px}#placementDock .design-toolbar>label{flex:1 1 170px;grid-column:auto}#placementDock .design-toolbar>button{flex:1 1 110px;min-height:34px;width:auto;padding:5px;font-size:13px}
.placement-fields{display:flex;gap:5px;align-items:center;flex-wrap:wrap}.placement-fields label{display:flex;align-items:center;gap:4px;margin:0;font-size:13px;white-space:nowrap}.placement-fields input[type=number]{width:78px;min-height:32px;padding:4px;font-size:13px}.placement-fields #pvAngleSlider{width:140px}
#placementDock #buildingList{display:flex!important;gap:5px;margin:4px 0;max-height:72px;overflow:auto}#placementDock #buildingList button{flex:1 1 150px;min-height:30px;padding:4px 6px;font-size:13px}#placementDock #apiDimensions,#placementDock #pvStats,#placementDock #stepStatus{font-size:13px!important;margin:3px 0;line-height:1.3}#placementDock #stepStatus:empty{display:none}
#parcelBaseMap{overflow:visible}#baseMapViewport{height:calc(100dvh - 235px)!important;min-height:300px;max-height:780px}#parcelBaseMap>.building-results{font-size:13px}#layoutMore,#parcelMore{padding:5px 8px;margin:5px 0;border:1px solid #d5e1db;border-radius:6px}#layoutMore>summary,#parcelMore>summary{font-size:13px;margin:2px}#solarProposal{display:none}#parcelBaseMap.expanded-design #placementDock{position:relative}#parcelBaseMap.expanded-design #baseMapViewport{height:100%!important;min-height:0}
@media(max-width:600px){#placementDock .design-toolbar>label{flex-basis:100%}#placementDock .design-toolbar>button{flex-basis:28%;min-height:32px}.placement-fields{gap:4px}.placement-fields label{font-size:12px}.placement-fields input[type=number]{width:65px}#baseMapViewport{height:calc(100dvh - 285px)!important;min-height:270px}#placementDock #buildingList{max-height:62px}#placementDock #pvStats{display:none}}
`;document.body.append(compactStyle);

// One action prepares the enlarged image and stages image-derived roof candidates.
const automaticRoof=document.createElement('button');automaticRoof.type='button';automaticRoof.id='automaticRoofScenario';automaticRoof.textContent='처마선 기준 패널 배치';automaticRoof.setAttribute('aria-controls','roofScenarioReview');
automaticRoof.onclick=()=>{
 if(!data||!roofs[active]){notice('주소를 검색하고 분석할 건물을 먼저 선택하세요.');return;}
 if(drawing||manualSession||correctionSession){notice('진행 중인 모서리 편집을 적용하거나 취소한 뒤 실행하세요.');return;}
 if(get('photoEdit').disabled||get('roofDetect').disabled&&photoReady){notice('사진 분석이 진행 중입니다. 완료 후 다시 시도하세요.');return;}
 get('pvMode').value='roof';redraw();
 automaticRoofRequest=photoRequest+1;
 get('stepStatus').textContent='200% 확대 → 사진 준비·분석 → 처마선 후보 표시 중…';
 get('photoEdit').click();
};
topbar.append(automaticRoof);
const scenarioReview=document.createElement('details');scenarioReview.id='roofScenarioReview';scenarioReview.open=true;
scenarioReview.innerHTML='<summary>처마선 후보 확인 · 실측 전 시나리오</summary><p>사진에서 찾은 선을 확인하세요. 모서리를 끌어 수정한 뒤 처마선 확인을 누르세요. 후보가 없으면 위성에서 건물선을 직접 지정하세요.</p>';
for(const id of ['photoEditStatus','roofDetectStatus','roofCandidates','roofAccept']){get(id).hidden=false;scenarioReview.append(get(id));}
workDock.append(scenarioReview);
const scenarioSetback=document.createElement('label');scenarioSetback.style.cssText='display:flex;align-items:center;gap:6px;font-size:13px;margin:4px 0';scenarioSetback.textContent='처마선 안쪽 이격 ';
const scenarioSetbackSelect=document.createElement('select');scenarioSetbackSelect.id='scenarioSetback';scenarioSetbackSelect.setAttribute('aria-label','시나리오 처마선 안쪽 이격');
for(const [v,t]of [['0.5','50cm (기본)'],['0.3','30cm'],['custom','직접 입력값']])scenarioSetbackSelect.add(new Option(t,v));
const scenarioAreaStatus=document.createElement('p');scenarioAreaStatus.id='scenarioAreaStatus';scenarioAreaStatus.setAttribute('role','status');scenarioAreaStatus.style.cssText='font-size:13px;margin:3px 0';
scenarioSetback.append(scenarioSetbackSelect);scenarioReview.querySelector('summary').after(scenarioSetback,scenarioAreaStatus);
scenarioSetbackSelect.onchange=()=>{
 if(scenarioSetbackSelect.value==='custom'){get('placementSettings').open=true;get('pvSetback').focus();return;}
 if(correctionSession||manualSession||drawing){scenarioSetbackSelect.value=[.5,.3].includes(+get('pvSetback').value)?String(+get('pvSetback').value):'custom';notice('모서리 편집을 적용하거나 취소한 뒤 이격을 변경하세요.');return;}
 const hadPlacement=placementReady;get('pvSetback').value=scenarioSetbackSelect.value;
 get('pvSetback').dispatchEvent(new Event('input',{bubbles:true}));
 if(hadPlacement&&roofs[active]?.confirmed!==false)get('applyLayout').click();else {save();redraw();}
};
window.addEventListener('solar-layout',({detail})=>{
 const value=+get('pvSetback').value;scenarioSetbackSelect.value=[.5,.3].includes(value)?String(value):'custom';
 const confirmed=roofs[active]?.confirmed!==false&&!!roofs[active];
 scenarioAreaStatus.textContent=detail.mode!=='roof'?'건물을 선택해 처마선을 확정하세요.':!confirmed?'처마선 후보 · 확인 후 설치 영역과 패널을 확정합니다.':'흰 점선: 처마선 안쪽 '+f(value*100)+'cm 설치 영역 · '+detail.panels.length+'장 / '+f(detail.kw)+'kW · 실측 전 시나리오';
});

window.addEventListener('site-photo-ready',({detail})=>{if(detail.revision===photoRequest)scenarioReview.open=true;});
window.addEventListener('site-roof-proposals',({detail})=>{if(detail.revision===detectRevision)scenarioReview.open=true;});
window.addEventListener('parcel-plan',()=>{automaticRoofRequest=null;});window.addEventListener('parcel-plan-clear',()=>{automaticRoofRequest=null;});
const zoom200=document.createElement('button');zoom200.type='button';zoom200.textContent='200% 확대';zoom200.onclick=()=>{send('site-map-zoom200');get('stepStatus').textContent='200% 확대 표시 · 실제 치수와 패널 장수는 유지됩니다.'};
const reportButton=document.createElement('button');reportButton.type='button';reportButton.textContent='고객 제안서 / PDF';reportButton.onclick=()=>{const status=document.getElementById('proposalDownloadStatus');try{if(!layout?.panels?.length){status.textContent='패널 배치가 없습니다. 위에서 건물을 선택하고 패널 배치를 누르세요.';return}send('solar-layout-report',{layout:structuredClone(layout),options:{...baseOptions(),tilt:layout.structure?.cfg.panelTilt??baseOptions().tilt},project:currentProject(),dimensions:roofs[active]?apiBuildingDimensions(roofs[active]):null,address:data?.roadAddress||data?.parcelAddress||get('query').value,siteInfo:proposalSiteInfo(),installationDimensions:proposalInstallationDimensions()})}catch(e){status.textContent='제안서 준비 실패 · '+e.message}};topbar.append(zoom200);
const proposalDock=document.createElement('section');proposalDock.id='customerProposalDownload';proposalDock.innerHTML='<h2>고객 제안서 다운로드</h2><p>전체 배치·입체도·부재 치수·접합 상세·물량을 PDF로 저장하고, 전 페이지 이미지와 행정서류 참고 자료 ZIP을 함께 만듭니다.</p><p id="proposalDownloadStatus" role="status" aria-live="polite"></p><button id="customerProposalCancel" type="button" hidden>출력 생성 취소</button><div id="proposalDownloadLinks"></div>';
reportButton.textContent='고객 제안서 제출하기 · ZIP 다운로드';reportButton.id='customerProposalMake';proposalDock.querySelector('p').after(reportButton);document.querySelector('main').append(proposalDock);


// Page scrolling must not resize the map as mobile browser chrome opens/closes.
const gestureStyle=document.createElement('style');gestureStyle.textContent=`#placementDock{touch-action:pan-y;position:relative}#baseMapViewport{touch-action:none;height:clamp(300px,60svh,780px)!important;overscroll-behavior:contain}#baseMapViewport svg{touch-action:none}#baseMapControls,#baseMapControls button,#baseMapControls select{touch-action:manipulation}#parcelBaseMap.expanded-design #baseMapViewport{height:100%!important}`;document.head.append(gestureStyle);

function proposalSiteInfo(){
 const area=ring=>{const a=ring[0];return Math.abs(ring.reduce((sum,p,i)=>{const q=ring[(i+1)%ring.length];return sum+(p[0]-a[0])*(q[1]-a[1])-(q[0]-a[0])*(p[1]-a[1])},0))/2};
 const parcels=(data?.features||[]).map(feature=>{const polys=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;return {address:feature.address||data.parcelAddress,pnu:feature.pnu,area:polys.reduce((s,p)=>s+area(p[0])-p.slice(1).reduce((n,r)=>n+area(r),0),0)}});
 return {roadAddress:data?.roadAddress||'',parcelAddress:data?.parcelAddress||parcels[0]?.address||'',parcels,totalLandArea:parcels.reduce((s,p)=>s+p.area,0),buildingArea:roofs.reduce((s,r)=>s+area(r.points),0),source:data?.source||'브이월드 좌표',retrievedAt:data?.retrievedAt||''};
}

function proposalInstallationDimensions(){const r=roofs[active];if(!r||!layout?.panels?.length)return null;const [a,b]=r.points,t=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(t),s=Math.sin(t),points=layout.panels.flatMap(p=>p.points).map(([x,y])=>[(x-a[0])*c+(y-a[1])*s,-(x-a[0])*s+(y-a[1])*c]),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),depth=Math.max(...ys)-Math.min(...ys);return {width:Math.max(...xs)-Math.min(...xs),depth,slopeDepth:depth/Math.cos(Number(layout?.structure?.cfg?.panelTilt??get('pvTilt').value)*Math.PI/180)};}

const structureUI=installStructurePlanner(mapPanel);
structureConfig=structureUI.getConfig();
mapPanel.after(structureUI.root);
function applyStructureChange(next){if(correctionSession||manualSession){send('structure-config-sync',structureConfig);notice('건물선 보정을 완료하거나 취소한 뒤 구조물 조건을 변경하세요.');return;}const before=currentProject();const roof=roofs[active];if(roof?.type==='gable'&&get('pvMode').value==='roof')next={...next,roofTilt:roof.activeFace?roof.tiltB:roof.tiltA};if(roof&&get('pvMode').value==='roof'&&roof.type!=='gable'){roof.tiltA=Number(next.roofTilt??0);roof.tiltB=roof.tiltA;}structureConfig=next;get('pvTilt').value=String(next.panelTilt);if(!data){send('structure-error','주소와 건물을 먼저 선택하세요.');return;}if(next.enabled)placementReady=true;if(redraw()===false&&before.integrity){const reason=lastLayoutError;restoreProject(before);const message='변경 적용 안 됨 · 이전 설계 유지 · '+reason;notice(message);get('stepStatus').textContent=message;send('structure-change-rejected',{message});}}
window.addEventListener('structure-config',({detail})=>applyStructureChange({...detail,autoTiers:structureConfig.autoTiers,tierOverrides:structureConfig.tierOverrides,exclusions:structureConfig.exclusions}));

window.addEventListener('apply-shadow-layout',({detail})=>{applyStructureChange(automaticShadowSettings(structureConfig,detail))});
window.addEventListener("main-tier-mode",({detail})=>{applyStructureChange({...structureConfig,...detail})});

window.addEventListener("main-structure-edit",({detail})=>{applyStructureChange({...structureConfig,...detail})});

const projectFieldIds=['query','pvMode','pvWidth','pvLength','pvWatts','pvPanelGap','pvGap','pvSetback','pvAngle','pvTilt','pvOpacity','mixedZones','showInset50mm'];
function currentPermitSummary(layout,ready){
 if(!ready||!layout?.panels?.length||!Number.isFinite(layout.kw)||layout.kw<=0)return null;
 const zones=layout.mixed?layout.zonePlans:[layout];
 const ratings=new Set(zones.map(zone=>zone.watts));
 const sizes=new Set(zones.map(zone=>{
  const p=zone.parameters||{};
  return [p.moduleWidth,p.moduleLength].sort((a,b)=>a-b).join('x');
 }));
 return {panelCount:layout.panels.length,dcKwp:layout.kw,mixedPanelRatings:ratings.size>1,mixedPanelDimensions:sizes.size>1};
}
export function currentProject(){return structuredClone({schema:'energy-project/1',designModel:'roof-plane/1',data,roofs,draft,active,apiFeatures,placementReady,angleReady,structureConfig,integrity:designIntegrity(layout),permitSummary:currentPermitSummary(layout,placementReady),fields:{...Object.fromEntries(projectFieldIds.map(id=>[id,get(id)?.type==='checkbox'?get(id).checked:get(id)?.value])),mixedZones:!!layout?.mixed}})}
const restoredAxis=new WeakMap();
function applyProject(copy){previousZone=null;data=copy.data;roofs=(copy.roofs||[]).filter(r=>r.confirmed===true&&(r.source==='manual'||r.source==='photo-auto'||(r.source==='api'&&r.apiKey&&r.originalPoints)));draft=copy.draft||[];active=Math.min(Math.max(0,copy.active||0),Math.max(0,roofs.length-1));apiFeatures=copy.apiFeatures||[];renderApiBuildingList();placementReady=!!copy.placementReady&&(copy.fields?.pvMode!=='roof'||roofs.length>0);angleReady=!!copy.angleReady;structureConfig={...defaultStructure,...copy.structureConfig};for(const id of projectFieldIds){const input=get(id),value=copy.fields?.[id];if(!input)continue;if(input.type==='checkbox')input.checked=value===true;else if(value!==undefined)input.value=value;}key=data?JSON.stringify(data.features.map(f=>f.pnu||f.geometry)):'';picking(false);previousZone=get('pvMode').value==='roof'?roofs[active]:data;editor();if(!data){layout=empty();send('solar-layout',layout);get('stepStatus').textContent='주소와 영역을 선택하거나 프로젝트를 불러오세요.';notice('현재 배치 없음 · 프로젝트를 불러오세요.');return;}if(redraw()===false)throw Error(lastLayoutError);}
// JSONB reorders adjustment keys. Reconstruct the cutting editor's original
// member and field order only when the first fingerprint comparison fails.
function restoreCutOrder(project){
 const rank=id=>{
  const m=/^(?:Z(\d+)-)?([PBC])(\d+)$/.exec(id);
  return m?[Number(m[1]||0),'PBC'.indexOf(m[2]),Number(m[3])]:null;
 };
 let changed=false;
 function visit(value){
  if(!value||typeof value!=='object')return;
  const options=value.cuttingOptions, rows=options?.adjustments;
  if(rows&&typeof rows==='object'&&!Array.isArray(rows)){
   const ids=Object.keys(rows);
   if(ids.length&&ids.every(id=>rank(id)&&rows[id]&&typeof rows[id]==='object'&&!Array.isArray(rows[id]))){
    ids.sort((a,b)=>{
     const x=rank(a),y=rank(b);
     return x[0]-y[0]||x[1]-y[1]||x[2]-y[2];
    });
    const ordered=Object.fromEntries(ids.map(id=>{
     const row=rows[id];
     const keys=[...new Set(['start','end','signature',...Object.keys(row)])];
     return [id,Object.fromEntries(keys.filter(k=>Object.hasOwn(row,k)).map(k=>[k,row[k]]))];
    }));
    if(JSON.stringify(rows)!==JSON.stringify(ordered)){
     options.adjustments=ordered;
     changed=true;
    }
   }
  }
  for(const child of Object.values(value))visit(child);
 }
 visit(project.structureConfig);
 visit(project.roofs);
 return changed;
}
export function restoreProject(p){if(restoringProject)throw Error('이미 프로젝트를 복원 중입니다.');if(manualSession||correctionSession)throw Error('영역 지정·보정을 완료하거나 취소한 뒤 복원하세요.');const copy=validateProject(p),before=currentProject(),migrated=!!copy.integrity&&copy.designModel!=='roof-plane/1';if(migrated){for(const r of copy.roofs){if(r.type!=='gable'){const tilt=Number(r.structureSettings?.roofTilt??copy.structureConfig?.roofTilt??0);r.tiltA=tilt;r.tiltB=tilt;}}copy.placementReady=false;copy.angleReady=false;copy.integrity=null;}restoringProject=true;let actual;try{applyProject(copy);actual=designIntegrity(layout);
 if(copy.integrity&&copy.integrity.fingerprint!==actual?.fingerprint){
  const retry=validateProject(p);
  if(restoreCutOrder(retry)){
   applyProject(retry);
   actual=designIntegrity(layout);
  }
 }
 // Never accept a nearby checksum. Only retry the neighbouring angle
 // on a single roof, retaining the original or reconstructed cut order.
 if(copy.integrity&&actual&&actual.fingerprint!==copy.integrity.fingerprint&&copy.roofs.length===1&&copy.fields.pvMode==='roof'&&!copy.fields.mixedZones&&copy.roofs[0].type!=='gable'&&actual.summary.panels===copy.integrity.summary?.panels){
  retryAngle:for(const step of [1,-1])for(const ordered of [false,true]){
   const candidate=validateProject(p);
   if(ordered&&!restoreCutOrder(candidate))continue;
   restoredAxis.set(candidate.roofs[0],step);
   try{applyProject(candidate);actual=designIntegrity(layout);}catch{continue;}
   if(actual?.fingerprint===copy.integrity.fingerprint)break retryAngle;
  }
 }
 try{assertIntegrity(copy.integrity,actual);}catch(err){
   err.recalculatedPanels=actual?.summary?.panels;
   throw err;
  }}catch(error){try{applyProject(before);}catch{}throw error;}finally{restoringProject=false;}const result={verified:!!copy.integrity,migrated,integrity:actual,repairedFields:copy.repairedFields||[]};window.dispatchEvent(new CustomEvent('project-restored',{detail:{data:structuredClone(data),...result}}));return result;}


const excludeTools=document.createElement('div');excludeTools.className='struct-actions';excludeTools.innerHTML='<button type="button" id="excludeStart">제외 영역 그리기</button><button type="button" id="excludeFinish">제외 영역 확정</button><button type="button" id="excludeCancel">그리기 취소</button><label>저장된 제외 영역<select id="excludeList"></select></label><button type="button" id="excludeDelete">선택 영역 삭제</button><p id="excludeStatus" role="status">용마루·환기구·통로를 피할 범위의 꼭짓점을 지도에서 순서대로 누르세요.</p>';structureUI.root.prepend(excludeTools);
const excludeStatus=get('excludeStatus'),excludeList=get('excludeList');
function listExclusions(){excludeList.replaceChildren(...(structureConfig.exclusions||[]).map((r,i)=>new Option(`제외 영역 ${i+1} · ${r.length}점`,String(i))))}
get('excludeStart').onclick=()=>{if(!data){excludeStatus.textContent='주소와 영역을 먼저 선택하세요.';return}exclusionDraft=[];exclusionDrawing=true;send('site-roof-picking',{on:true,crosshair:false});excludeStatus.textContent='지도에서 3개 이상의 꼭짓점을 순서대로 누른 뒤 확정하세요.';get('baseMapViewport').scrollIntoView({block:'center',behavior:'smooth'})};
get('excludeFinish').onclick=()=>{if(!exclusionDrawing||exclusionDraft.length<3){excludeStatus.textContent='3점 이상 지정하세요.';return}if(!simpleRing(exclusionDraft)){excludeStatus.textContent='교차하지 않는 영역을 지정하세요.';return}structureConfig.exclusions=[...(structureConfig.exclusions||[]),structuredClone(exclusionDraft)];exclusionDrawing=false;exclusionDraft=[];send('site-roof-picking',false);listExclusions();redraw();excludeStatus.textContent='제외 영역 적용 완료 · 단 수 후보와 배치를 다시 계산했습니다.'};
get('excludeCancel').onclick=()=>{exclusionDrawing=false;exclusionDraft=[];send('site-roof-picking',false);redraw();excludeStatus.textContent='제외 영역 그리기를 취소했습니다.'};
get('excludeDelete').onclick=()=>{const i=Number(excludeList.value);if(excludeList.value==='')return;structureConfig.exclusions=(structureConfig.exclusions||[]).filter((_,j)=>j!==i);listExclusions();redraw()};window.addEventListener('project-restored',listExclusions);

const zoneNote=document.createElement('p');zoneNote.className='struct-note';structureUI.root.prepend(zoneNote);window.addEventListener('solar-layout',()=>{zoneNote.textContent=(get('pvMode').value==='roof'?`현재 편집: 건물·구역 ${active+1} / ${roofs.length}`:'현재 편집: 선택 필지')+' · 구역별 각도·높이·단 수·패널 규격을 따로 보관합니다. 현재 구역만 계산·출력합니다.'});

const mixedLabel=document.createElement('label');mixedLabel.className='struct-enable';mixedLabel.innerHTML='<input id="mixedZones" type="checkbox">모든 건물·지붕면 통합 보기·발주 (구역 간 음영 별도 확인)';structureUI.root.prepend(mixedLabel);get('mixedZones').onchange=redraw;

// Corrections change the selected roof only; cadastral/API source geometry stays intact.
const correctionButton=document.createElement('button');correctionButton.type='button';correctionButton.id='buildingCorrection';correctionButton.textContent='건물 보정';correctionButton.setAttribute('aria-expanded','false');topbar.append(correctionButton);
const correctionPanel=document.createElement('section');correctionPanel.id='buildingCorrectionPanel';correctionPanel.hidden=true;correctionPanel.style.cssText='padding:8px;border:1px solid #95b9aa;border-radius:10px;background:#f4faf7;font-size:13px';
correctionPanel.innerHTML='<strong>건물 외곽 보정</strong><p style="margin:5px 0">사진의 건물 끝에 빨간 모서리를 끌어 맞추세요. 끌기가 어려우면 번호 버튼을 누르고 사진의 새 위치를 누르세요. 흰 실선은 건물선, 주황 점선은 안쪽 이격선입니다.</p><div class="work" style="gap:5px;margin:4px 0"><button type="button" id="correctionRedraw">외곽 다시 지정</button><button type="button" id="correctionOriginal">API 원본</button><button type="button" id="correctionApply">보정 적용</button><button type="button" id="correctionCancel">취소</button></div><p id="correctionStatus" role="status" style="margin:4px 0"></p>';
workDock.append(correctionPanel);const pointButtons=document.createElement('div');pointButtons.id='correctionPoints';pointButtons.className='work';correctionPanel.insertBefore(pointButtons,get('correctionStatus'));function correctionPointButtons(){pointButtons.replaceChildren();for(const [i]of (roofs[active]?.points||[]).entries()){const b=document.createElement('button');b.type='button';b.textContent=(i+1)+'번 점 이동';b.onclick=()=>{editPoint=i;draft=[];picking(true);get('correctionStatus').textContent=(i+1)+'번 점을 옮길 위치를 사진에서 누르세요.';redraw();};pointButtons.append(b);}}
function cancelCorrection(){if(!correctionSession)return;const session=correctionSession;active=session.active;roofs[active]=session.snapshot;previousZone=roofs[active];structureConfig=session.config;placementReady=session.placementReady;angleReady=session.angleReady;correctionSession=null;draft=[];editPoint=-1;picking(false);if(get('buildingCorrectionPanel')){get('buildingCorrectionPanel').hidden=true;get('buildingCorrection').setAttribute('aria-expanded','false');}}
function decorateCorrection(result){
 result.outlineEditing=!!(manualSession||correctionSession||drawing);
 result.editableRoof=false;
 result.controlPoints=[];
 if(!drawing&&!exclusionDrawing)result.draft=[];
 if(manualSession||(correctionSession&&drawing&&editPoint<0)){result.correction=null;result.candidates=[];result.panels=[];result.regions=[];result.insets=[];result.controlPoints=draft;result.draft=draft;result.editableRoof=false;return;}const roof=roofs[active];result.editableRoof=!!roof&&!!correctionSession&&!drawing;
 if(!roof||result.mode!=='roof')return;
 if(drawing)result.controlPoints=draft;if(correctionSession){result.candidates=[];result.controlPoints=drawing?draft:roof.points;}
if(roof){result.candidates=(result.candidates||[]).filter(r=>JSON.stringify(r)!==JSON.stringify(apiFeatures.find(f=>buildingCorrectionKey(f)===roof.apiKey)?.geometry.coordinates[0]));result.correction={points:roof.points,inset:insetFacet({points:roof.points,tilt:roof.tiltA??0},Math.max(0,+get('pvSetback').value||0))};}}
correctionButton.onclick=()=>{if(correctionSession){cancelCorrection();editor();redraw();return;}if(!roofs[active]&&apiFeatures.length===1)get('buildingList').children[0]?.click();if(get('pvMode').value!=='roof'||!roofs[active]){notice('보정할 건물을 선택하세요.');get('buildingList').scrollIntoView({block:'center',behavior:'smooth'});return;}correctionSession={history:[],snapshot:structuredClone(roofs[active]),config:structuredClone(structureConfig),placementReady,angleReady,active};placementReady=false;correctionPanel.hidden=false;correctionPointButtons();correctionButton.setAttribute('aria-expanded','true');get('showBuildingBoundary').checked=true;applyBoundaryChecks();get('correctionStatus').textContent='점을 끌거나 아래 번호를 선택해 사진을 누르세요. 모서리 이동 후 보정 적용을 누르세요. 이격 '+f(+get('pvSetback').value*100)+'cm';picking(false);redraw();};
get('correctionCancel').onclick=()=>{cancelCorrection();editor();redraw();};
get('correctionRedraw').onclick=()=>{if(!correctionSession)return;draft=[];editPoint=-1;picking(true);redraw();get('correctionStatus').textContent='기존 선과 관계없이 모서리를 둘레 순서대로 3점 이상 찍고 마지막 점을 더블클릭하거나 보정 적용을 누르세요.';};
get('correctionOriginal').onclick=()=>{if(!correctionSession)return;roofs[active]=originalRoof(roofs[active]);draft=[];editPoint=-1;picking(false);editor();redraw();get('correctionStatus').textContent='API 원본 미리보기입니다. 적용하면 저장된 보정도 해제됩니다.';};
get('correctionApply').onclick=()=>{
 if(!correctionSession)return;
 const session=correctionSession;
 try{
  if(drawing&&editPoint>=0)throw Error('선택 점 이동을 완료하세요.');
  const wasDrawing=drawing;
  const updated=correctedRoof(roofs[active],wasDrawing?draft:roofs[active].points);
  roofFaces(updated);
  rememberOutline(session);lastOutline.result=updated;
  let storageWarning='';
  try{if(updated.apiKey)saveRoofCorrection(localStorage,updated);}catch{storageWarning=' · 브라우저 보정 저장 실패: 프로젝트 파일을 저장하세요.';}
  if(wasDrawing&&get('mixedZones'))get('mixedZones').checked=false;
  roofs[active]=updated;previousZone=updated;
  structureConfig=structuredClone(session.config);
  correctionSession=null;draft=[];editPoint=-1;picking(false);
  correctionPanel.hidden=true;correctionButton.setAttribute('aria-expanded','false');
  placementReady=updated.corrected||session.placementReady;angleReady=session.angleReady;
  let warning='';
  if(redraw()===false){
   warning=' · 패널 배치 재계산 필요: '+lastLayoutError;
   placementReady=false;angleReady=false;redraw();
  }
  save();editor();
  get('buildingStatus').textContent='건물 외곽 지정 완료'+warning+storageWarning;
 }catch(error){
  get('correctionStatus').textContent=error.message;
  get('precisionReadout').textContent=error.message;
 }
};


// Simple roof outline: tap every corner, then explicitly close the polygon.
const manualButton=document.createElement('button');manualButton.id='manualRoofStart';manualButton.type='button';manualButton.textContent='위성에서 건물선 지정';topbar.prepend(manualButton);
const manualPanel=document.createElement('section');manualPanel.id='manualRoofPanel';manualPanel.hidden=true;manualPanel.innerHTML='<p id="manualRoofStatus" role="status">건물 모서리를 둘레 순서대로 찍으세요.</p><div><button type="button" id="manualRoofUndo">한 점 취소</button><button type="button" id="manualRoofFinish">영역 완료</button><button type="button" id="manualRoofCancel">취소</button></div>';
get('baseMapViewport').before(manualPanel);
const manualStyle=document.createElement('style');manualStyle.textContent='#manualRoofPanel[hidden]{display:none!important}#manualRoofPanel{padding:6px;background:#f2f8f5;border:1px solid #aac8b9;border-radius:8px;margin:4px 0}#manualRoofPanel p{font-size:13px;line-height:1.3;margin:2px 0 6px}#manualRoofPanel>div{display:flex;gap:5px}#manualRoofPanel button{flex:1;font-size:13px;min-height:40px;padding:5px}body.manual-roof-edit #precisionControls,body.manual-roof-edit #placementDock,body.manual-roof-edit #baseMapControls{display:none!important}body.manual-roof-edit #baseMapViewport{height:65svh!important;min-height:280px}#manualRoofStart{background:#086954;font-weight:750}';document.head.append(manualStyle);
function cancelManualRoof(){if(!manualSession)return;get("pvMode").value=manualSession.mode;angleReady=manualSession.angleReady;roofs=manualSession.roofs;active=manualSession.active;placementReady=manualSession.placementReady;manualSession=null;draft=[];editPoint=-1;picking(false);manualPanel.hidden=true;document.body.classList.remove('manual-roof-edit');editor();redraw();}
function startManualRoof(append=false){if(ridgeDraft){ridgeDraft=null;send('site-roof-picking',false);}if(!data){notice('주소를 먼저 검색하세요.');return;}if(!append&&!manualSession&&(correctionSession||roofs[active]?.apiKey)){if(!correctionSession)correctionButton.onclick();get('correctionRedraw').click();return;}cancelCorrection();if(manualSession)return;queryRevision++;manualSession={angleReady,mode:get("pvMode").value,roofs:structuredClone(roofs),active,placementReady,append};get('pvMode').value='roof';get('showBuildingBoundary').checked=true;applyBoundaryChecks();draft=[];editPoint=-1;placementReady=false;manualPanel.hidden=false;correctionPanel.hidden=true;document.body.classList.add('manual-roof-edit');get('manualRoofStatus').textContent='기존 선과 관계없이 모서리를 둘레 순서대로 3점 이상 찍고 마지막 점을 더블클릭하거나 영역 완료를 누르세요.';picking(true);redraw();send('site-map-manual-fit');manualPanel.scrollIntoView({block:'start',behavior:'instant'});}
manualButton.onclick=()=>startManualRoof(false);const addRoofPlane=document.createElement('button');addRoofPlane.type='button';addRoofPlane.textContent='독립 지붕면 추가';addRoofPlane.onclick=()=>startManualRoof(true);roofSurfaceDesign.querySelector('[data-diagram]').before(addRoofPlane);
get('manualRoofUndo').onclick=()=>{draft.pop();redraw();get('manualRoofStatus').textContent=draft.length+'점 지정 · 모서리를 순서대로 찍으세요.';};
get('manualRoofFinish').onclick=()=>{try{commit(draft);document.body.classList.remove('manual-roof-edit');}catch(e){get('manualRoofStatus').textContent=e.message;}};
get('manualRoofCancel').onclick=cancelManualRoof;

// The same roof geometry drives the aerial map and the lower design window.
function alignSelectedRoof(restore=false){try{if(manualSession||correctionSession)throw Error('영역 완료 또는 보정 적용 후 대칭을 맞추세요.');const roof=roofs[active];if(!roof)throw Error('건물 모서리 4점을 지정하고 영역 완료를 누르세요.');let next;if(restore){if(!roof.symmetryOriginalPoints)throw Error('되돌릴 대칭 보정이 없습니다.');next={...roof,points:roof.symmetryOriginalPoints.map(p=>p.slice())};delete next.symmetryOriginalPoints;}else{next={...roof,points:symmetricRectangle(roof.points),symmetryOriginalPoints:roof.symmetryOriginalPoints||roof.points.map(p=>p.slice()),type:'flat',ridge:[]};}if(!insetFacet({points:next.points,tilt:0},+get('pvSetback').value).length)throw Error('이격선이 생성되지 않습니다. 이격값을 확인하세요.');if(next.apiKey){next=correctedRoof(next,next.points);saveRoofCorrection(localStorage,next);}roofs[active]=next;placementReady=true;save();editor();redraw();const message=restore?'대칭 보정 전 점으로 복원했습니다.':'좌우 대칭 적용 · 마주 보는 변은 평행, 모서리는 직각으로 맞췄습니다.';get('buildingStatus').textContent=message;get('stepStatus').textContent=message;get('roofSymmetryStatus').textContent=message;}catch(error){get('roofSymmetryStatus').textContent=error.message;notice(error.message);}}
const symmetryTools=document.createElement('div');symmetryTools.className='struct-actions';symmetryTools.innerHTML='<button type="button" id="roofSymmetry">좌우 대칭 맞추기</button><button type="button" id="roofSymmetryUndo">대칭 되돌리기</button><span id="roofSymmetryStatus" role="status" style="font-size:13px"></span>';
structureUI.root.querySelector('.struct-actions').before(symmetryTools);get('roofSymmetry').onclick=()=>alignSelectedRoof();get('roofSymmetryUndo').onclick=()=>alignSelectedRoof(true);

window.addEventListener('apply-panel-standard',()=>{get('pvWidth').value='1304';get('pvLength').value='2384';structureConfig={...structureConfig,...defaultStructure,reserveShadow:structureConfig.reserveShadow,axis:structureConfig.axis,tiers:structureConfig.tiers,autoTiers:structureConfig.autoTiers,exclusions:structureConfig.exclusions};for(const el of document.querySelectorAll('#structurePlanner [data-key]')){const v=structureConfig[el.dataset.key];if(v!==undefined){if(el.type==='checkbox')el.checked=!!v;else el.value=String(v)}}get('pvTilt').value=String(structureConfig.panelTilt);placementReady=true;redraw();});

window.addEventListener('apply-product-selection',({detail})=>{const before=currentProject();if(!layout?.structure||layout.mixed){notice('단일 배치를 먼저 선택하세요.');return;}const {productPanelFields,...patch}=detail;for(const [id,v] of Object.entries(productPanelFields||{}))if(['pvWidth','pvLength','pvWatts'].includes(id))get(id).value=String(v);structureConfig={...structureConfig,...patch};if(redraw()===false){const reason=lastLayoutError;restoreProject(before);notice('제품 적용 실패 · 이전 설계 유지 · '+reason);}else{save();notice('제품 규격 적용됨 · 검토를 다시 실행하세요.');}});



const roofViewStyle=document.createElement('style');roofViewStyle.textContent='#roofSurfaceDesign .roof-views{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}#roofSurfaceDesign .roof-view{min-width:0;border:1px solid #b7cfc4;border-radius:8px;padding:8px}#roofSurfaceDesign .roof-view h4,#roofSurfaceDesign .roof-view p{margin:5px 0}#roofSurfaceDesign .roof-view svg{display:block;width:100%;height:auto;max-height:none}#roofSurfaceDesign .roof-tables{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#roofSurfaceDesign .roof-tables>div{min-width:0;overflow:auto}#roofSurfaceDesign .roof-tables table{width:100%;font-size:13px}#roofSurfaceDesign .roof-tables th,#roofSurfaceDesign .roof-tables td{padding:5px;text-align:right;white-space:nowrap}@media(max-width:850px){#roofSurfaceDesign .roof-views,#roofSurfaceDesign .roof-tables{grid-template-columns:1fr}}';document.head.append(roofViewStyle);get('parcelBaseMap').after(roofSurfaceDesign);sr('yaw').onchange=()=>renderRoofSurface(layout);

function obstacleOverlay(roof){if(!roof)return [];const ridge=ridgeExclusion(roof,Number(roof.ridgeClearance||0));return [...(roof.obstacles||[]),...(roof.holes||[]).map(points=>({points,confirmed:true})),...(structureConfig.exclusions||[]).map(points=>({points,confirmed:true})),...(ridge.length?[{points:ridge,confirmed:true,kind:'용마루'}]:[])];}
let obstacleRevision=0,obstacleRequest=null;
const obstacleUI=document.createElement('section');obstacleUI.id='roofObstacleTools';obstacleUI.innerHTML='<h3>지붕 장애물·통로 제외</h3><p>실제 선택 지붕의 항공영상에서 색상·밝기 대비 영역을 찾습니다. 황색 후보는 설비·그림자·지붕 재질일 수 있으므로 사진 확인 후 확정하세요. 미검출은 장애물 없음이 아닙니다.</p><button type="button" id="obstacleScan">장애물 후보 자동 찾기</button> <label>용마루 제외 폭 (전체 수평 m) <input id="ridgeClearance" type="number" min="0" max="10" step="0.1" value="0"></label> <button type="button" id="ridgeApply">용마루 폭 적용</button><p id="obstacleStatus" role="status">지붕 선택 후 분석하세요.</p><div id="obstacleList"></div><button type="button" id="obstacleAccept">선택 후보 제외 확정</button> <button type="button" id="obstacleReject">선택 후보 제거·해제</button><p>통로·환기구 등 미검출 영역은 아래 제외 영역 그리기로 추가하세요. 기존 이격값은 제외 경계에도 적용합니다.</p>';
roofSurfaceDesign.after(obstacleUI);obstacleUI.hidden=true;
function refreshObstacles(){const roof=get('pvMode').value==='roof'?roofs[active]:null;obstacleUI.hidden=!roof;if(!roof)return;get('ridgeClearance').value=String(roof.ridgeClearance||0);get('ridgeApply').disabled=roof.type!=='gable';get('ridgeClearance').disabled=roof.type!=='gable';get('obstacleScan').disabled=!!obstacleRequest;const list=get('obstacleList');list.replaceChildren();for(const [i,o] of (roof.obstacles||[]).entries()){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=String(i);label.append(input,document.createTextNode(' '+(o.confirmed?'확정 제외':'미확인 후보')+' '+(i+1)+' · '+o.shape+' · 약 '+f(o.area)+'㎡'));label.style.display='block';list.append(label);}}
function obstacleChanged(message){save();redraw();refreshObstacles();get('obstacleStatus').textContent=message+' · '+get('stepStatus').textContent;}
get('obstacleScan').onclick=()=>{const roof=roofs[active];if(!data||!roof||correctionSession||manualSession)return;obstacleRequest={revision:++obstacleRevision,roof,points:JSON.stringify(roof.points)};refreshObstacles();get('obstacleStatus').textContent='선택 지붕 항공영상 분석 중…';send('site-obstacle-detect',{revision:obstacleRevision,points:roof.points});};
window.addEventListener('site-obstacle-result',({detail})=>{if(!obstacleRequest||detail.revision!==obstacleRequest.revision)return;const req=obstacleRequest;obstacleRequest=null;const roof=roofs[active];if(roof!==req.roof||JSON.stringify(roof?.points)!==req.points){refreshObstacles();get('obstacleStatus').textContent='설계 영역 변경으로 영상 분석 결과를 폐기했습니다.';return;}if(detail.error){refreshObstacles();get('obstacleStatus').textContent=detail.error;return;}const old=(roof.obstacles||[]).filter(o=>o.confirmed);const similar=(a,b)=>{const center=o=>o.points.reduce((v,p)=>[v[0]+p[0]/o.points.length,v[1]+p[1]/o.points.length],[0,0]);const p=center(a),q=center(b);return Math.hypot(p[0]-q[0],p[1]-q[1])<.5;};const candidates=(detail.proposals||[]).filter(o=>simpleRing(o.points)&&!old.some(a=>similar(a,o))).map(o=>({...o,confirmed:false}));roof.obstacles=[...old,...candidates];obstacleChanged('영상 후보 '+candidates.length+'개 · 확인 전 배치 제외되지 않음');});
const checkedObstacles=()=>new Set([...get('obstacleList').querySelectorAll('input:checked')].map(i=>Number(i.value)));
get('obstacleAccept').onclick=()=>{const roof=roofs[active],chosen=checkedObstacles();if(!roof||!chosen.size)return;roof.obstacles.forEach((o,i)=>{if(chosen.has(i))o.confirmed=true;});obstacleChanged('선택 후보 제외 확정');};
get('obstacleReject').onclick=()=>{const roof=roofs[active],chosen=checkedObstacles();if(!roof||!chosen.size)return;roof.obstacles=roof.obstacles.filter((_,i)=>!chosen.has(i));obstacleChanged('선택 후보 제거·해제');};
get('ridgeApply').onclick=()=>{const roof=roofs[active],width=Number(get('ridgeClearance').value);if(!roof||roof.type!=='gable'||!Number.isFinite(width)||width<0||width>10){get('obstacleStatus').textContent='용마루 폭은 0~10m입니다.';return;}roof.ridgeClearance=width;obstacleChanged('용마루 전체 폭 '+f(width)+'m 적용');};
window.addEventListener('solar-layout',refreshObstacles);refreshObstacles();


async function makePermitElectricalAttachment(result){
 const {electricalSvg}=await import('./electrical-plan.mjs');
 const url=URL.createObjectURL(new Blob([electricalSvg(result)],{type:'image/svg+xml'}));
 try{
  const image=new Image();
  image.src=url;
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=1400;
  canvas.height=Math.min(2400,Math.max(1,Math.round(image.naturalHeight*1400/image.naturalWidth)));
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const data=canvas.toDataURL('image/png');
  return data.length<=3500000?{schema:'energy-electrical-preview/1',png:data}:null;
 }finally{URL.revokeObjectURL(url);}
}

async function permitDesignIdentity(plantId,design,panels){
 const digest=async value=>{
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item)));
  return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
 };
 const roofs=design.roofs.filter(roof=>roof.confirmed===true);
 const buildingIds=design.fields.pvMode==='roof'
  ?await Promise.all(roofs.map(roof=>roof.apiKey||digest(roof.originalPoints||roof.points).then(hash=>'manual:'+hash)))
  :['land'];
 const parcelIds=(design.data?.features||[]).map(feature=>feature.pnu||feature.properties?.pnu||feature.properties?.PNU)
  .map(value=>String(value||'').trim()).filter(value=>/^\d{19}$/.test(value));
 const layoutRevision=await digest({
  parcels:design.data?.features,roofs:roofs.map(({points,holes,ridge,ridgeLine,ridgeFraction,type,tiltA,tiltB,structureSettings,structureFields,faceSettings})=>({points,holes,ridge,ridgeLine,ridgeFraction,type,tiltA,tiltB,structureSettings,structureFields,faceSettings})),
  fields:design.fields,structure:design.structureConfig,panels
 });
 return {plantId,buildingIds:[...new Set(buildingIds)].sort(),parcelIds:[...new Set(parcelIds)].sort(),layoutRevision};
}
// Keep these controls outside the dock, which is hidden during manual drawing.
const editActions=document.createElement('div');
editActions.id='mapEditActions';
editActions.className='no-print';
editActions.innerHTML='<button type="button" id="mapUndo">↶ 한 단계 취소</button><button type="button" id="mapCancel">작업 취소</button><button type="button" id="mapRestart">처음으로</button><small role="status"></small>';
mapPanel.querySelector('.map-stage').before(editActions);
const editStyle=document.createElement('style');
editStyle.textContent='#mapEditActions{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:3px;margin:2px 0;flex:none}#parcelBaseMap #mapEditActions button{min-width:0;min-height:30px;padding:3px;font-size:13px;background:#eff7f4;color:#124c42;border:1px solid #9fbeb4;border-radius:5px;font-weight:700}#mapEditActions small{grid-column:1/-1;color:#16483d;font-size:12px}#mapEditActions small:empty{display:none}';
document.head.append(editStyle);
const editNote=msg=>{editActions.querySelector('small').textContent=msg;};
let lastOutline=null;
function rememberOutline(session){
 lastOutline={site:data,active:session.active,roofs:session.roofs||roofs.map((r,i)=>i===session.active?session.snapshot:r),
 config:session.config||structuredClone(structureConfig),placementReady:session.placementReady,angleReady:session.angleReady,
 mixed:get('mixedZones')?.checked,mode:session.mode||get('pvMode').value,apiKey:session.snapshot?.apiKey};
 lastOutline.roofs=structuredClone(lastOutline.roofs);
}
function undoOutline(){
 if(!lastOutline||lastOutline.site!==data||lastOutline.result!==roofs[active])return editNote('취소할 건물선 작업이 없습니다.');
 const old=lastOutline;
 lastOutline=null;
 roofs=old.roofs;active=old.active;structureConfig=old.config;
 get('pvMode').value=old.mode;
 if(get('mixedZones'))get('mixedZones').checked=old.mixed;
 placementReady=old.placementReady;angleReady=old.angleReady;previousZone=roofs[active];
 draft=[];editPoint=-1;picking(false);editor();redraw();save();
 editNote('이전 건물선으로 돌아왔습니다.');
 if(old.apiKey)try{saveRoofCorrection(localStorage,roofs[active]);}catch{editNote('건물선을 되돌렸지만 브라우저 저장에 실패했습니다.');}
}
function rememberMove(){
 if(editActions.querySelector('small').textContent)editNote('모서리 이동 · 한 단계 취소로 되돌릴 수 있습니다.');
 if(!correctionSession||drawing)return;
 const history=correctionSession.history;
 history.push(structuredClone(roofs[active]));
 if(history.length>50)history.shift();
}
window.addEventListener('site-roof-control-start',rememberMove);
get('mapUndo').onclick=()=>{
 if(exclusionDrawing){exclusionDraft.pop();redraw();return editNote('제외 영역 '+exclusionDraft.length+'점');}
 if(ridgeDraft){ridgeDraft.pop();return editNote('용마루 '+ridgeDraft.length+'점');}
 if(drawing&&editPoint>=0){editPoint=-1;picking(false);redraw();return editNote('점 이동을 취소했습니다.');}
 if(drawing&&draft.length){
  draft.pop();redraw();
  const msg=draft.length+'점 지정 · 다음 모서리를 누르세요.';
  if(manualSession||correctionSession)get(manualSession?'manualRoofStatus':'correctionStatus').textContent=msg;
  return editNote(msg);
 }
 if(correctionSession?.history.length&&!drawing){
  roofs[active]=correctionSession.history.pop();previousZone=roofs[active];
  correctionPointButtons();editor();redraw();return editNote('직전 모서리 이동을 취소했습니다.');
 }
 if(drawing||correctionSession||manualSession)return get('mapCancel').click();
 undoOutline();
};
get('mapCancel').onclick=()=>{
 if(exclusionDrawing)get('excludeCancel').click();
 else if(ridgeDraft||pendingRidge){ridgeDraft=null;pendingRidge=null;send('site-roof-picking',false);sr('ridge-status').textContent='용마루 지정 취소';}
 else if(manualSession)cancelManualRoof();
 else if(correctionSession){cancelCorrection();editor();redraw();}
 else if(drawing){draft=[];editPoint=-1;picking(false);redraw();}
 else return undoOutline();
 editNote('진행 중인 작업을 취소했습니다.');
};
get('mapRestart').onclick=()=>{
 if(!data)return editNote('먼저 주소를 조회하세요.');
 if(exclusionDrawing){exclusionDraft=[];redraw();return editNote('제외 영역을 처음부터 찍으세요.');}
 if(ridgeDraft){ridgeDraft=[];return editNote('용마루 시작점을 찍으세요.');}
 pendingRidge=null;
 if(manualSession){draft=[];editPoint=-1;picking(true);redraw();get('manualRoofStatus').textContent='첫 모서리를 찍으세요.';}
 else if(correctionSession||roofs[active]){
  if(!correctionSession)correctionButton.click();
  if(!correctionSession)return editNote('건물형을 선택하세요.');
  roofs[active]=structuredClone(correctionSession.snapshot);
  correctionSession.history=[];
  get('correctionRedraw').click();
 }else startManualRoof(false);
 editNote('첫 모서리부터 다시 찍으세요. 작업 취소로 이전 선을 복구할 수 있습니다.');
};
for(const type of ['parcel-plan','parcel-plan-clear','project-restored'])window.addEventListener(type,()=>{lastOutline=null;editNote('');});
window.addEventListener('site-map-point',()=>{if(drawing&&draft.length)editNote(draft.length+'점 지정 · 다음 모서리를 누르세요.');});

// Keep only scalar geometry results for the administrative handoff.
function siteTransfer(design,result){
 const mode=design.fields.pvMode;
 const zones=result.mixed?result.zonePlans:[result];
 const faces=[];
 if(mode==='roof')design.roofs.forEach((roof,i)=>{
  if(!roof.confirmed)return;
  const surfaces=roofAssembly(roof).surfaces;
  faces.push({roof:i,horizontal:surfaces.reduce((a,b)=>a+b.horizontalArea,0),slope:surfaces.reduce((a,b)=>a+b.slopeArea,0)});
 });
 const blocks=zones.map(zone=>{
  const cfg=zone.structure?.cfg||{};
  const elevations=zone.panels.flatMap(p=>(p.points3||[]).map(q=>q[2]));
  const valid=elevations.length===zone.panels.length*4&&elevations.length>0&&elevations.every(Number.isFinite);
  const directions=new Set();
  for(const p of zone.panels){
   const a=p.points?.[0],b=p.points?.[3],z=p.points3;
   if(!a||!b||!z?.[3])continue;
   const sign=Math.sign(z[0][2]-z[3][2]);
   if(!sign)continue;
   const degrees=Math.atan2((b[0]-a[0])*sign,(b[1]-a[1])*sign)*180/Math.PI;
   if(Number.isFinite(degrees))directions.add((Math.round((degrees+360)*100)%36000)/100);
  }
  return {roof:mode==='roof'?(zone.roofIndex??design.active):null,panels:zone.panels.length,kw:zone.kw,
   panelArea:zone.structure?.panelArea,azimuths:[...directions],layoutMode:cfg.layoutMode,
   minZ:valid?elevations.reduce((a,b)=>Math.min(a,b),Infinity):null,
   maxZ:valid?elevations.reduce((a,b)=>Math.max(a,b),-Infinity):null};
 });
 // In a 2D-only project panel.roof is the original roof index, not the active tab.
 if(mode==='roof'&&!result.structure&&!result.mixed){
  const byRoof=new Map();
  for(const p of result.panels){
   if(!Number.isInteger(p.roof)||!design.roofs[p.roof])return null;
   byRoof.set(p.roof,(byRoof.get(p.roof)||0)+1);
  }
  const watts=Number(design.fields.pvWatts);
  if(!(watts>0)||Math.abs(result.kw-result.panels.length*watts/1000)>.001)return null;
  blocks.splice(0,blocks.length,...Array.from(byRoof,([roof,panels])=>({roof,panels,kw:panels*watts/1000,azimuths:[],minZ:null,maxZ:null})));
 }
 return {schema:'energy-site/1',revision:design.identity.layoutRevision,preparedAt:new Date().toISOString(),faces,blocks};
}
// Verify the saved revision before offering a read-only handoff.
async function verifiedSiteCopy(id,d,result,plan){
 if(!d.placementReady||!plan.panels?.length||result.migrated)return null;
 const revision=d.identity?.layoutRevision||d.integrity?.fingerprint;
 if(!revision)return null;
 if(d.identity?.layoutRevision){
  const computed=await permitDesignIdentity(id,d,plan.panels);
  if(d.identity.plantId!==id||computed.layoutRevision!==revision)throw Error('저장된 배치 개정과 재계산 결과가 다릅니다.');
 }else if(!result.verified)return null;
 const info=siteTransfer({...d,identity:{layoutRevision:revision}},plan);
 info.preparedAt=d.siteTransfer?.revision===revision?d.siteTransfer.preparedAt:null;
 return info;
}
export async function preparePlantDesign(activePlant,design,revision){
 const {designRevision}=await import('./design-state.mjs');
 if(projectRestoring()||!design.placementReady||!layout?.panels?.length||!design.permitSummary)throw Error('건물선 편집을 완료하고 패널을 배치하세요.');
   const {currentElectricalResult}=await import('./electrical-plan.mjs');
   design.identity=await permitDesignIdentity(activePlant,design,layout?.panels||[]);
   design.siteTransfer=siteTransfer(design,layout);
   if(designRevision()!==revision)throw Error('설계가 변경됐습니다. 다시 저장하세요.');
   const electrical=currentElectricalResult(revision);
   if(electrical){
    const attachment=await makePermitElectricalAttachment(electrical);
    if(designRevision()!==revision||JSON.stringify(currentElectricalResult(revision))!==JSON.stringify(electrical))throw Error('설계 또는 전기 입력이 바뀌었습니다. 다시 검사하고 저장하세요.');
    if(attachment)design.permitElectricalAttachment=attachment;
    const e=electrical.settings;
    const site=design.data||{};
    const address=[site.roadAddress,site.parcelAddress].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(' / ')||design.fields.query;
    const ratings=[...new Set((electrical.panels||[]).map(panel=>panel.watts))];
    design.permitElectrical={...electrical,identity:design.identity,fields:{
     address,count:electrical.summary.panels,watts:ratings.length===1?ratings[0]:undefined,
     module:e.moduleSource?e.moduleModel:undefined,inverter:e.inverterSource?e.inverterModel:undefined,
     invUnit:e.inverterSource?e.acKw:undefined,invCount:e.inverterSource?e.inverters:undefined,
     invOutput:e.inverterSource&&e.acVoltage?e.acVoltage+' V':undefined
    }};
   }
   return design;
}
const plantLinkParams=new URLSearchParams(location.search);
const plantLinkNonce=plantLinkParams.get('plantSession');
// Integration preview: trust only the dedicated Taehaengseo preview, never arbitrary origins.
const plantHubOrigin='https://taehaengseo-git-dev-work-package-r-4bfdfe-choiseokbins-projects.vercel.app';
const plantHost=window.parent!==window?window.parent:window.opener;
if(plantLinkNonce&&plantHost){
 const hub=plantHost;
 const panel=document.createElement('section');
 panel.className='struct-actions';
 panel.innerHTML='<strong data-plant-name>태행서 발전소</strong><button type="button" disabled>이 발전소에 설계 저장</button><p role="status">발전소를 불러오는 중입니다.</p>';
 get('lookupPanel').before(panel);
 const button=panel.querySelector('button'), status=panel.querySelector('[role=status]');
 let pendingKey=null,pendingRevision=null,wantReview=false;
 const proceed=document.createElement('button');
 proceed.type='button';proceed.textContent='저장 후 서류로';proceed.disabled=true;
 button.after(proceed);
 const trigger=()=>{if(!button.disabled)button.onclick(true);};
 proceed.onclick=trigger;
 window.addEventListener('plant-save-review',trigger);
 let trialOnly=false;
 let activePlant,plantAddress='',registeredSite=null,reviewRequired=false,reviewRevision=null;
 const clean=v=>String(v||'').replace(/\s+/g,'');
 function sameSite(design){
  const site=design?.data;
  if(!site?.features?.length)return false;
  const expected=clean(plantAddress);
  if(!expected)return true;
  const aliases=[site.roadAddress,site.parcelAddress].filter(Boolean);
  if(!aliases.length)aliases.push(design.fields?.query);
  if(aliases.some(v=>clean(v)===expected||(/[가-힣]/.test(expected)&&String(v||'').split(/\s+/).some((_,i,words)=>words.slice(i).join('')===expected))))return true;
  const ids=d=>(d?.features||[]).map(f=>f.pnu).filter(Boolean).sort();
  const original=ids(registeredSite),next=ids(site);
  return original.length>0&&original.length===registeredSite.features.length&&next.length===site.features.length&&JSON.stringify(original)===JSON.stringify(next);
 }
 function offerBackup(){
  for(const key of ['energy-project-autosave-v1','energy-project-autosave-v1-backup']){
   try{
    const saved=JSON.parse(localStorage.getItem(key)||'null')?.project;
    if(!plantAddress||!sameSite(saved)||!saved.integrity||saved.integrity.fingerprint===currentProject().integrity?.fingerprint)continue;
    const recover=document.createElement('button');
    recover.type='button';
    recover.textContent='이전 기기 저장본 불러오기 ('+(saved.integrity.summary?.panels??'?')+'장)';
    recover.onclick=()=>{
     try{
      restoreProject(saved);
      status.textContent='기기 저장본을 열었습니다. 주소와 수량을 확인한 뒤 저장하세요.';
      recover.remove();
     }catch(e){status.textContent='기기 저장본을 열지 못했습니다. '+e.message;}
    };
    panel.append(recover);break;
   }catch{}
  }
 }
 let saveTimeout;
 const tellHub=(type,fields={})=>hub.postMessage({type,nonce:plantLinkNonce,...fields},plantHubOrigin);
 window.addEventListener('message',event=>{
  if(event.origin!==plantHubOrigin||event.source!==hub||event.data?.nonce!==plantLinkNonce)return;
  const message=event.data;
  if(message.type==='plant-submit'){trigger();return;}
  if(message.type==='plant-open'&&!activePlant){
   try{
    panel.querySelector('[data-plant-name]').textContent=message.name;
    const summary=message.design?.schema==='energy-layout-summary/1'?message.design:null;
    plantAddress=message.address||summary?.building||message.design?.fields?.query||'';
    panel.querySelector('[data-plant-name]').textContent=[message.name,plantAddress].filter(Boolean).join(' · ');
    if(summary){
     get('clearLookup').click();
     get('query').value=plantAddress;
     get('pvMode').value='roof';
     status.textContent='예비 배치 '+(summary.panel_count??'?')+'장 · 건물선이 없습니다. 주소를 확인하고 건물 설계 후 패널을 배치하거나 프로젝트 JSON을 불러오세요.';
    }else if(message.design){
     try{
      const result=restoreProject(message.design);
      if(!result.migrated&&message.readOnlyReview){
       const savedPlan=layout;
       verifiedSiteCopy(message.id,message.design,result,savedPlan).then(info=>{
        if(!info||layout!==savedPlan)return;
        const copyButton=document.createElement('button');
        copyButton.type='button';copyButton.textContent='저장본 대조 후 서류로';
        copyButton.dataset.originalReview='true';
        copyButton.onclick=()=>{
         if(layout!==savedPlan||projectRestoring()){status.textContent='배치가 변경됐습니다. 저장 후 서류로를 이용하세요.';return;}
         tellHub('plant-checked-review',{info});
        };
        panel.append(copyButton);
        status.textContent='저장본 대조 일치 · '+savedPlan.panels.length+'장 · 수정 없이 서류로 이동할 수 있습니다.';
       }).catch(err=>{status.textContent='배치 대조 실패 · '+err.message;});
      }
      status.textContent=result.migrated?'이전 설계 조건을 불러왔습니다. 패널을 다시 배치하세요.':result.verified?'저장된 설계를 불러왔습니다.':'저장된 설계를 열었습니다. 원본 대조 여부를 확인하세요.';
     }catch(error){
      if(!error.message.startsWith('저장본과 재계산 결과가 다릅니다.'))throw error;
      const draftCopy=validateProject(message.design);
      draftCopy.placementReady=false;
      draftCopy.angleReady=false;
      draftCopy.integrity=null;
      for(const key of ['identity','permitSummary','permitElectrical','permitElectricalAttachment'])delete draftCopy[key];
      restoreProject(draftCopy);
      reviewRequired=true;
      status.textContent='원본 대조 실패 · 저장 '+(message.design.integrity?.summary?.panels??'?')+'장 / 재계산 '+(error.recalculatedPanels??'?')+'장 · 세부 설계가 일치하지 않아 원본 덮어쓰기를 보류했습니다. 주소와 설계 조건만 열었습니다. 작업 JSON을 불러오거나 재배치 후 비교하세요.';
     }
     registeredSite=message.design.data;
    }else{
     get('clearLookup').click();
     get('query').value=message.address||'';
     if(message.address)get('buildingAddressSearch').click();
     status.textContent=message.address?'등록 주소에서 설계를 시작합니다.':'설계할 현장 주소를 입력하세요.';
    }
    activePlant=message.id;
    const ks=message.equipment, fks=ks?.fields;
    if(fks?.module&&[fks.width,fks.length,fks.watts].every(x=>Number.isFinite(+x)&&+x>0)){
     const offer=document.createElement('button');
     offer.type='button';offer.id='usePlantModule';
     offer.textContent='태행서 '+fks.module+' · '+fks.watts+'W · '+fks.width+'×'+fks.length+'mm 적용';
     if(reviewRequired)offer.textContent+=' · 원본과 분리한 사본 시험';
     offer.onclick=()=>{
      if(reviewRequired&&activePlant===message.id&&!trialOnly){
       if(!confirm('세부 설계가 일치하지 않습니다. 현재 화면 대신 저장된 조건으로 시험 사본을 열까요? 이 창에서는 발전소 저장과 서류 전송을 막습니다.'))return;
       try{
        const trial=validateProject(message.design);
        if(trial.identity?.plantId!==activePlant||!sameSite(trial)||trial.fields.mixedZones||!trial.placementReady)throw Error('발전소와 단일 배치를 확인하세요.');
        for(const k of ['identity','permitSummary','permitElectrical','permitElectricalAttachment','siteTransfer','integrity'])delete trial[k];
        const product={...ksTemplate('panel'),manufacturer:ks.maker,model:ks.model,source:'태행서 KS',revision:ks.code,spec:{widthMm:fks.width,lengthMm:fks.length,watts:fks.watts,voc:fks.ksVoc,vmp:fks.voltage,isc:fks.ksIsc,imp:fks.ksImp}};
        const {productPanelFields,...patch}=ksPatch(product,trial.structureConfig);
        Object.assign(trial.fields,productPanelFields);
        Object.assign(trial.structureConfig,patch);
        const roof=trial.roofs[trial.active||0];
        if(roof){
         roof.structureFields={...roof.structureFields,...productPanelFields};
         roof.structureSettings={...roof.structureSettings,...patch};
        }
        restoreProject(trial);
        trialOnly=true;
        button.disabled=proceed.disabled=offer.disabled=true;
        panel.querySelector('[data-plant-name]').textContent+=' · 시험 사본 (발전소 저장 차단)';
        status.textContent='시험 사본 · 원본 대조 실패 · '+fks.watts+'W 재계산 '+(layout?.panels?.length||0)+'장 · 원본 유지 · 종료 후 다시 열어 주세요.';
       }catch(err){status.textContent='사본 시험 중단 · '+err.message;}
       return;
      }
      if(activePlant!==message.id||!layout?.structure||layout.mixed||reviewRequired){notice(reviewRequired?'원본 대조 실패 · 제품 적용 보류':layout?.mixed?'혼합 배치 · 구역별 규격 확인 필요':'단일 구조 배치 후 적용하세요.');return;}
      if(!confirm('모듈 변경으로 수량과 배치가 달라질 수 있습니다. 다시 계산할까요?'))return;
      try{
       const product={...ksTemplate('panel'),manufacturer:ks.maker,model:ks.model,source:'태행서 KS',revision:ks.code,spec:{widthMm:fks.width,lengthMm:fks.length,watts:fks.watts,voc:fks.ksVoc,vmp:fks.voltage,isc:fks.ksIsc,imp:fks.ksImp}};
       window.dispatchEvent(new CustomEvent('apply-product-selection',{detail:ksPatch(product,structureConfig)}));
       panel.querySelector('[data-original-review]')?.remove();
       status.textContent=get('pvStats').textContent;
      }catch(error){notice(error.message);}
     };
     panel.append(offer);
    }
    button.textContent=message.local?'이 기기에 설계 저장':'이 발전소에 설계 저장';
    proceed.disabled=false;
    if(summary||reviewRequired){
     const loadFile=document.createElement('button');
     loadFile.type='button';loadFile.textContent='작업 JSON 불러오기';
     loadFile.onclick=()=>get('projectLoadFile')?.click();
     panel.append(loadFile);
    }
    offerBackup();
    button.disabled=false;
   }catch(error){status.textContent='설계 복원 실패 · '+error.message;}
  }
  if(message.type==='plant-result'){
   clearTimeout(saveTimeout);
   const checked=message.verified&&message.verified===pendingKey;
   button.disabled=proceed.disabled=!activePlant;
   if(!checked){status.textContent=message.error||'저장본 재확인 실패 · 다시 조회하세요.';return;}
   reviewRequired=false;
   const go=wantReview,version=pendingRevision;
   pendingKey=null;
   status.textContent=(message.store||'태행서')+' 저장 및 재조회 확인 · 서류 반영 대기';
   if(go)import('./design-state.mjs').then(({designRevision})=>{
    if(projectRestoring()||version!==designRevision()){status.textContent='저장 중 설계가 변경됐습니다. 현재 설계를 다시 저장하세요.';return;}
    tellHub('plant-show-review',{revision:message.verified});
   });
  }
 });
 button.onclick=async action=>{
  if(trialOnly){status.textContent='시험 사본은 발전소에 저장할 수 없습니다.';return;}
  wantReview=action===true;
  if(hub.closed){status.textContent='태행서 화면을 열고 발전소를 다시 선택하세요.';return;}
  try{
   const {designRevision}=await import('./design-state.mjs');
   const revision=designRevision();
   const design=currentProject();
   if(projectRestoring()){status.textContent='건물선 편집을 완료하거나 취소한 뒤 저장하세요.';return;}
   if(design.data?.features?.length&&!sameSite(design)){
    status.textContent='저장 중단 · 등록 주소 '+plantAddress+'와 현재 설계 주소가 다릅니다. 프로젝트 전체 저장으로 파일을 받은 뒤 해당 발전소에서 불러오세요.';return;
   }
   if(!design.data?.features?.length||!design.placementReady||!layout?.panels?.length){status.textContent='주소를 조회하고 패널을 배치한 뒤 저장하세요.';return;}
   if(reviewRequired&&reviewRevision!==revision){
    reviewRevision=revision;
    status.textContent='현재 배치 '+layout.panels.length+'장으로 기존 저장본을 교체하려면 주소와 장수를 확인 후 저장을 한 번 더 누르세요.';
    return;
   }
   if(reviewRequired&&!confirm('원본 대조에 실패한 설계입니다. 재배치한 현재 설계로 저장본을 교체하시겠습니까?')){reviewRevision=null;return;}
   reviewRevision=null;
   button.disabled=proceed.disabled=true;
   status.textContent='태행서에 설계를 저장하는 중입니다.';
   await preparePlantDesign(activePlant,design,revision);
   pendingRevision=revision;
   pendingKey=design.identity.layoutRevision;
   tellHub('plant-save',{design});
   saveTimeout=setTimeout(()=>{pendingKey=null;button.disabled=proceed.disabled=false;status.textContent='저장 확인을 받지 못했습니다. 태행서 창을 확인하세요.';},15000);
  }catch(error){button.disabled=proceed.disabled=false;status.textContent=error.message;}
 };
 if(document.readyState==='complete')tellHub('plant-ready');
 else window.addEventListener('load',()=>tellHub('plant-ready'),{once:true});
}

import {installRoofParts} from './roof-part-picker.mjs';
installRoofParts(()=>{
 const roof=get('pvMode').value==='roof'?roofs[active]:null;
 const block=manualSession||correctionSession||drawing||ridgeDraft||pendingRidge||exclusionDrawing?'지도 편집 또는 용마루 지정을 먼저 완료하세요.':!roof?'건물형에서 건물선을 먼저 선택하세요.':'';
 return {roof,index:active,block};
},(kind,a,b,ridge)=>{
 const old=roofs[active];
 if(kind!=='gable'&&old.type!=='gable'&&Number(old.tiltA||0)===a)return '';
 if(kind==='gable'&&old.type==='gable'&&old.tiltA===a&&old.tiltB===b&&(old.ridgeLine||Number(old.ridgeFraction??.5)===ridge/100))return '';
 if(kind==='gable'&&!old.ridgeLine&&old.points.length!==4)return '네 점이 아닌 외곽은 지도에서 용마루를 먼저 지정하고 경사를 적용하세요.';
 if(kind!=='gable'&&old.type==='gable'&&!confirm('현재 박공의 용마루와 B면이 사라집니다. 변경할까요?'))return '변경을 취소했습니다.';
 sr('type').value=kind==='gable'?'gable':'flat';
 sr('tilt').value=a;
 if(kind==='gable'){sr('tilt-b').value=b;sr('ridge').value=ridge;if(old.type!=='gable')sr('face').value='0';}
 sr('apply').click();
 if(roofs[active]===old){const problem=sr('area').textContent;renderRoofSurface();return problem||'지붕 적용 조건을 확인하세요.';}
 return '';
});


/* Building analysis is tied to the selected footprint, not the whole parcel. */
const roofAnalysisBox=document.createElement('section');roofAnalysisBox.id='roofAnalysisWorkshop';
roofAnalysisBox.innerHTML='<h3>건물선 자동 분석 · 지붕 형태 선택</h3><p>브이월드 원본 보존 · 항공사진 외곽 후보 비교 · 박공 용마루 검토 후 구조물 계산</p><button type="button" data-ra="run">건물선·위성사진 자동 대조</button><button type="button" data-ra="vision">영상 AI로 지붕 유형 분석</button><label><input type="checkbox" data-ra="consent"> 영상의 외부 AI 처리 이용권을 확인했고 전송에 동의합니다.</label><p data-ra="status" role="status">주소 일치 건물을 선택하세요.</p><label>외곽선 <select data-ra="outline"><option value="0">API 원본 유지</option></select></label><label>지붕 유형 <select data-ra="type"><option value="">확인 필요</option><option value="gable">박공형</option><option value="slab">슬래브형</option><option value="mono">편경사형</option></select></label><label>기존 지붕 A 경사 ° <input data-ra="tilt" type="number" min="-45" max="45" step=".1" placeholder="확인 후 입력"></label><label>박공 B면 경사 ° <input data-ra="tiltb" type="number" min=".1" max="45" step=".1" placeholder="확인 후 입력"></label><p data-ra="ridge"></p><button type="button" data-ra="apply" disabled>검토한 외곽·지붕 유형 적용 → 구조물 재계산</button><p>용마루 중앙 추정은 실제 검출이 아닙니다. 경사각은 영상만으로 확정하지 않습니다. 지붕·부재의 구조 안전성은 별도 검토합니다.</p>';
roofSurfaceDesign.before(roofAnalysisBox);
const ra=k=>roofAnalysisBox.querySelector('[data-ra="'+k+'"]');
let raRevision=0,raPending=null,raResult=null;
function raSelected(){return get('pvMode').value==='roof'?roofs[active]:null;}
function raKey(r){return r?JSON.stringify([r.apiKey,r.points,active]):'';}
function raClear(){raRevision++;raPending=null;raResult=null;ra('run').disabled=false;ra('vision').disabled=false;ra('apply').disabled=true;ra('outline').replaceChildren(new Option('API 원본 유지','0'));ra('type').value='';ra('tilt').value='';ra('tiltb').value='';ra('ridge').textContent='';}
function startRoofAnalysis(vision=false){
 const r=raSelected();if(!r||manualSession||correctionSession||drawing||ridgeDraft||pendingRidge||exclusionDrawing){ra('status').textContent='건물 선택·보정 작업을 완료하세요.';return;}
 if(vision&&!ra('consent').checked){ra('status').textContent='영상 이용권과 외부 처리 동의를 확인하세요.';return;}
 raClear();const revision=raRevision;raPending={revision,key:raKey(r),roof:structuredClone(r)};ra('run').disabled=ra('vision').disabled=true;ra('status').textContent=vision?'항공영상 및 AI 분석 중…':'선택 건물의 항공영상과 원본 좌표를 대조 중…';send('site-roof-analysis',{revision,points:r.points,vision});
}
ra('run').onclick=()=>startRoofAnalysis(false);ra('vision').onclick=()=>startRoofAnalysis(true);
function raRidge(){
 if(!raResult)return null;const points=chooseOutline(raResult.roof.points,raResult.proposals,Number(ra('outline').value));const vision=raResult.vision;
 if(vision?.type==='gable'&&vision.ridge?.length===2&&Number(ra('outline').value)===vision.candidateIndex){try{const {ridge}=splitRoofOutline(points,vision.ridge);return {line:ridge,lengthM:distance(ridge[0],ridge[1]),method:'vision-candidate',azimuth:ridgeCandidate(points).azimuth};}catch{}}
 return ridgeCandidate(points);
}
function raPreview(){try{const r=raRidge();ra('ridge').textContent=ra('type').value==='gable'?'용마루 '+(r.method==='vision-candidate'?'영상 AI 후보':'중앙 기하 추정 · 실제 영상 검출 아님')+' · '+f(r.lengthM)+'m · 적용 전 확인':'';ra('apply').disabled=!raResult||!ra('type').value;}catch(e){ra('ridge').textContent=e.message;ra('apply').disabled=true;}}
window.addEventListener('site-roof-analysis-result',({detail})=>{
 if(!raPending||detail.revision!==raPending.revision||raPending.key!==raKey(raSelected()))return;
 const pending=raPending;raPending=null;ra('run').disabled=ra('vision').disabled=false;
 if(detail.error){ra('status').textContent=detail.error;return;}
 raResult={...detail,roof:pending.roof,key:pending.key,proposals:detail.proposals||[]};
 for(const [i,c] of raResult.proposals.entries()){const m=c.buildingMatch,opt=new Option('영상 후보 '+(i+1)+' · 원본 포함 '+Math.round((m?.coverage||0)*100)+'% / 후보 포함 '+Math.round((m?.precision||0)*100)+'%',String(i+1));try{chooseOutline(pending.roof.points,raResult.proposals,i+1);}catch{opt.disabled=true;opt.textContent+=' · 직접 보정 필요';}ra('outline').add(opt);}
 const vision=detail.vision;if(vision){const opt=[...ra('outline').options].find(x=>x.value===String(vision.candidateIndex)&&!x.disabled);if(opt)ra('outline').value=opt.value;ra('type').value=vision.type==='unknown'?'':vision.type;}
 ra('status').textContent=(vision?'영상 AI 추천: '+vision.type+' · '+vision.reason:detail.visionError?'영상 AI 미완료: '+detail.visionError:'기존 영상 외곽 분석 완료 · 지붕 유형은 확인 필요')+' · 후보 '+raResult.proposals.length+'개 · '+(raResult.proposals.length?'사진과 대조 후 적용하세요.':'보정 후보 없음(불일치 확정 아님). API 원본 유지 또는 직접 보정 가능합니다.');
 raPreview();
});
for(const k of ['outline','type'])ra(k).addEventListener('change',raPreview);
ra('apply').onclick=()=>{
 try{
  if(!raResult||raResult.key!==raKey(raSelected())||manualSession||correctionSession||drawing||ridgeDraft||pendingRidge||exclusionDrawing)throw Error('선택 건물 변경 · 다시 분석하세요.');
  const type=ra('type').value;if(!type)throw Error('지붕 유형을 확인하세요.');
  const a=type==='slab'?0:Number(ra('tilt').value),b=type==='gable'?Number(ra('tiltb').value):a;
  if(type!=='slab'&&(ra('tilt').value===''||!Number.isFinite(a)||Math.abs(a)>45||a===0)||type==='gable'&&(ra('tiltb').value===''||a<=0||b<=0||b>45))throw Error('확인한 기존 지붕 경사를 입력하세요.');
  const before=currentProject(),p=structuredClone(before),old=p.roofs[p.active],points=chooseOutline(raResult.roof.points,raResult.proposals,Number(ra('outline').value));
  const ridge=type==='gable'?raRidge():null,baseAz=ridgeCandidate(points).azimuth,az=Number.isFinite(p.structureConfig.panelAzimuth)?p.structureConfig.panelAzimuth:baseAz;
  const roof=correctedRoof(old,points);Object.assign(roof,{type:type==='gable'?'gable':'flat',tiltA:a,tiltB:b,ridge:ridge?.line||[],ridgeLine:ridge?.line,activeFace:0,analysis:{source:raResult.vision?'vision-assisted':'local-image-analysis',vision:raResult.vision||null,outlineIndex:Number(ra('outline').value),ridgeMethod:ridge?.method||null,confirmedAs:'design-assumption',at:new Date().toISOString()}});
  roofAssembly(roof);
  const cfg={...p.structureConfig,enabled:true,layoutAlgorithm:'shadow-pack-v3',roofTilt:a,panelAzimuth:az,reverse:false,reserveShadow:true,autoTiers:true,tierOverrides:{}};roof.structureSettings=cfg;roof.faceSettings=type==='gable'?{0:{...cfg,roofTilt:a},1:{...cfg,roofTilt:b}}:{};
  p.roofs[p.active]=roof;p.structureConfig=cfg;p.fields={...p.fields,mixedZones:type==='gable'};p.placementReady=true;p.angleReady=true;p.integrity=null;
  if(!confirm('원본 건물선은 보존합니다. 확인한 지붕 유형과 경사를 설계 가정으로 적용하여 재계산할까요?'))return;
  restoreProject(p);save();raClear();ra('status').textContent='지붕 유형 적용 · '+(layout?.panels?.length||0)+'장 / '+f(layout?.kw||0)+'kW · 구조물 3종 비교 및 부재 치수 검토';
 }catch(e){ra('status').textContent='적용 보류 · '+e.message;}
};
window.addEventListener('parcel-plan-clear',()=>{raClear();ra('status').textContent='주소 일치 건물을 선택하세요.';});
window.addEventListener('parcel-plan',()=>{raClear();ra('status').textContent='주소 일치 건물을 선택하세요.';});
