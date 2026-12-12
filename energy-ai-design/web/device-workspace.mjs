// The same design workspace adapts to desktop windows and touch screens.
const style=document.createElement('style');
style.textContent=`
@media screen {
body main{box-sizing:border-box;width:100%;max-width:1600px!important;margin-inline:auto;padding-inline:clamp(12px,2vw,32px)}
#parcelBaseMap #baseMapViewport{height:clamp(360px,65dvh,1000px)!important;max-height:none}
#placementDock .design-toolbar>button,#baseMapControls button,#baseMapControls select{min-height:44px!important;font-size:14px!important}
#placementDock .placement-fields{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#placementDock .placement-fields label{display:flex;align-items:center;gap:5px;font-size:14px}
#placementDock input[type=number]{min-height:36px;font-size:16px;box-sizing:border-box}
#baseMapViewport:focus-visible{outline:3px solid #167a63;outline-offset:2px}
.device-workspace-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:8px 0}
.device-workspace-bar span{font-size:13px;color:#315b50}
.device-workspace-bar button{min-height:44px;font-size:14px}
#parcelBaseMap.expanded-design{box-sizing:border-box;width:100%;height:100dvh;overflow:auto;padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left))}
#parcelBaseMap.expanded-design>.map-stage{flex:1 0 260px;min-height:260px}
#parcelBaseMap.expanded-design #baseMapViewport{height:100%!important;min-height:260px}
@media(min-width:1000px){
#placementDock .design-toolbar{display:grid!important;grid-template-columns:minmax(200px,1.4fr) repeat(4,minmax(130px,1fr))}
#placementDock .design-toolbar>label{width:auto}
#placementDock #buildingList{max-height:100px}
}
@media(max-width:600px){
body main{padding:12px 10px}
#parcelBaseMap #baseMapViewport{height:clamp(300px,57dvh,650px)!important}
#placementDock .design-toolbar>button{flex-basis:40%;min-height:44px!important}
#placementDock .placement-fields label{font-size:13px}
#placementDock input[type=number]{max-width:85px}
.device-workspace-bar{gap:6px}.device-workspace-bar span{font-size:12px}
}
}
`;
style.textContent+=`
/* Keep placement controls compact so the aerial map stays in view. */
#parcelBaseMap #placementDock .design-toolbar{display:flex!important;flex-wrap:wrap;gap:3px!important;margin-bottom:3px!important}
#parcelBaseMap #placementDock .design-toolbar>button{flex:1 1 100px!important;min-height:30px!important;padding:3px 5px!important;font-size:13px!important;line-height:1.2!important}
#parcelBaseMap #placementDock .design-toolbar>label{flex:1 1 170px!important;margin:0!important;font-size:12px!important}
#parcelBaseMap #placementDock .design-toolbar select{min-height:28px!important;padding:2px 4px!important;font-size:13px!important}
#parcelBaseMap .device-workspace-bar{margin:2px 0!important;gap:4px!important}
#parcelBaseMap .device-workspace-bar button{min-height:28px!important;padding:3px 6px!important;font-size:12px!important}
#parcelBaseMap .device-workspace-bar span{font-size:12px!important}
#placementDock #placementSettings{margin:3px 0!important;padding:3px 5px!important}
#placementDock #placementSettings>summary{font-size:12px!important;line-height:1.3;margin:0!important}
#placementDock .placement-fields{gap:3px!important;padding-top:4px}
#placementDock .placement-fields input[type=number]{min-height:28px!important;padding:2px 4px!important;font-size:13px!important;width:64px!important}
#placementDock #buildingList{margin:3px 0!important;max-height:36px!important}
#placementDock #buildingList button{min-height:28px!important;padding:3px 5px!important;line-height:1.2!important}
#placementDock #apiDimensions,#placementDock #pvStats,#placementDock #stepStatus{margin:2px 0!important;font-size:12px!important;line-height:1.2!important}
`;
document.head.append(style);
const panel=document.getElementById('parcelBaseMap');
if(panel){
 const bar=document.createElement('div');bar.className='device-workspace-bar no-print';
 const help=document.createElement('span');
 const pointer=matchMedia('(pointer:fine)');
 const updateHelp=()=>{help.textContent=pointer.matches?'PC · 클릭으로 선택 / 드래그로 이동 / 휠로 확대·축소':'모바일 · 터치로 선택 / 한 손가락으로 이동 / 두 손가락으로 확대·축소'};
 updateHelp();pointer.addEventListener('change',updateHelp);
 const button=document.createElement('button');button.type='button';button.textContent='설계 화면 크게 보기';
 button.onclick=()=>document.querySelector('#baseMapControls button[aria-pressed]')?.click();
 // Use the existing workspace expansion handler, preserving all design controls.
 button.onclick=()=>{const expand=[...document.querySelectorAll('#baseMapControls button')].find(b=>b.textContent==='크게 보기'||b.textContent==='돌아가기');expand?.click();button.textContent=panel.classList.contains('expanded-design')?'기본 화면으로':'설계 화면 크게 보기'};
 new MutationObserver(()=>{button.textContent=panel.classList.contains('expanded-design')?'기본 화면으로':'설계 화면 크게 보기'}).observe(panel,{attributes:true,attributeFilter:['class']});
 bar.append(help,button);panel.querySelector('summary').after(bar);
}

// Keep the map available on narrow screens without hiding any editable parameter.
const dock=document.getElementById('placementDock'),fields=dock?.querySelector('.placement-fields');
if(fields){const settings=document.createElement('details'),summary=document.createElement('summary');settings.id='placementSettings';settings.append(summary);fields.before(settings);settings.append(fields);const phone=matchMedia('(max-width:700px)'),update=()=>{const v=id=>document.getElementById(id)?.value||'—';summary.textContent='패널 '+v('pvWidth')+'×'+v('pvLength')+'mm · '+v('pvWatts')+'W · '+v('pvTilt')+'° · 이격 '+v('pvSetback')+'m  (규격·각도 수정)';};settings.open=false;dock.addEventListener('input',update);dock.addEventListener('change',update);window.addEventListener('solar-layout',update);document.getElementById('applyAngle')?.addEventListener('click',()=>{settings.open=true;},true);update();}

// Three compact control rows above pane 1; keep original nodes and handlers.
function compactMapTools(){
 const dock=document.getElementById('placementDock'),toolbar=dock?.querySelector('.design-toolbar'),settings=document.getElementById('placementSettings');
 if(!toolbar||!settings||!document.getElementById('manualRoofStart')||document.getElementById('mapExtraTools'))return false;
 const byId=id=>document.getElementById(id),more=document.createElement('details'),summary=document.createElement('summary'),content=document.createElement('div');
 more.id='mapExtraTools';summary.textContent='도구·후보';content.className='map-extra-content';more.append(summary,content);
 const photo=byId('photoEdit');if(photo)content.append(photo);
 const inset=byId('showInset50mm')?.closest('label');
 for(const node of [inset,byId('buildingList'),byId('apiDimensions'),byId('pvStats'),byId('stepStatus'),byId('roofScenarioReview')])if(node)content.append(node);
 const utilities=document.createElement('div');utilities.id='mapUtilityRow';
 const buildings=document.createElement('select');buildings.id='mapBuildingSelect';buildings.setAttribute('aria-label','설치 건물 선택');
 utilities.append(settings,buildings,more);dock.append(utilities);
 const updateBuildings=()=>{const list=byId('buildingList'),buttons=[...list.querySelectorAll('button')],previous=buildings.value;buildings.replaceChildren();buildings.add(new Option(buttons.length?'건물 선택':'조회 후 선택',''));buttons.forEach((b,i)=>buildings.add(new Option(b.textContent,String(i))));buildings.value=previous;};
 updateBuildings();new MutationObserver(updateBuildings).observe(byId('buildingList'),{childList:true,subtree:true,characterData:true});
 buildings.onchange=()=>{if(buildings.value!=='')byId('buildingList').querySelectorAll('button')[Number(buildings.value)]?.click();};
 const texts={manualRoofStart:'건물선',buildingLookup:'건물 조회',applyLayout:'패널 배치',applyAngle:'각도',automaticRoofScenario:'처마 찾기',buildingCorrection:'보정'};
 for(const [id,text]of Object.entries(texts)){const button=byId(id);if(button){button.title=button.textContent;button.setAttribute('aria-label',button.textContent);button.textContent=text;}}
 const mode=byId('pvMode');mode.setAttribute('aria-label','설치 대상');mode.closest('label').classList.add('map-mode-control');for(const node of [...mode.closest('label').childNodes])if(node.nodeType===3)node.textContent='';mode.options[0].textContent='토지형';mode.options[1].textContent='건물형';
 const zoom=[...toolbar.querySelectorAll('button')].find(b=>b.textContent.includes('200%'));
 const order=[mode.closest('label'),byId('buildingLookup'),byId('manualRoofStart'),byId('automaticRoofScenario'),byId('applyLayout'),byId('applyAngle'),byId('buildingCorrection'),zoom];for(const node of order)if(node)toolbar.append(node);
 for(const id of ['automaticRoofScenario','photoEdit'])byId(id)?.addEventListener('click',()=>{settings.open=false;more.open=true;});
 byId('roofAccept')?.addEventListener('click',()=>{more.open=false;});
 settings.addEventListener('toggle',()=>{if(settings.open)more.open=false;});more.addEventListener('toggle',()=>{if(more.open)settings.open=false;});
 // Both help and full-screen controls remain available in the compact menu.
 const bar=document.querySelector('#parcelBaseMap .device-workspace-bar');if(bar)content.prepend(bar);
 const fold=document.createElement('button');
 fold.type='button';
 fold.id='mapToolsFold';
 fold.textContent='도구·후보 접기 ▲';
 fold.setAttribute('aria-controls','mapExtraTools');
 content.prepend(fold);
 function closeTools(returnFocus=false){
  more.open=false;
  if(returnFocus)summary.focus({preventScroll:true});
 }
 fold.onclick=()=>closeTools(true);
 more.addEventListener('toggle',()=>{
  summary.textContent=more.open?'도구·후보 접기 ▲':'도구·후보 ▼';
  if(more.open)content.scrollTop=0;
 });
 byId('buildingList').addEventListener('click',event=>{
  if(event.target.closest('button'))closeTools();
 });
 document.addEventListener('click',event=>{
  if(more.open&&!more.contains(event.target))closeTools();
 },true);
 window.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||!more.open)return;
  event.preventDefault();
  event.stopPropagation();
  closeTools(true);
 },true);
 const settingsSummary=settings.querySelector('summary');const shortSettings=()=>{if(settingsSummary.textContent!=='규격·각도'){settingsSummary.title=settingsSummary.textContent;settingsSummary.textContent='규격·각도';}};shortSettings();new MutationObserver(shortSettings).observe(settingsSummary,{childList:true,characterData:true,subtree:true});
 const css=document.createElement('style');css.textContent=`
 #parcelBaseMap #placementDock{padding:3px 0!important;container-type:inline-size}
 #parcelBaseMap #placementDock .design-toolbar{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px!important;margin:0 0 3px!important}
 #parcelBaseMap #placementDock .design-toolbar>button,#parcelBaseMap #placementDock .design-toolbar>label{box-sizing:border-box;min-width:0!important;width:100%!important;min-height:28px!important;height:28px!important;margin:0!important;padding:2px 3px!important;font-size:12px!important;line-height:1!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #parcelBaseMap #placementDock .map-mode-control{font-size:0!important;display:block!important}
 #parcelBaseMap #placementDock .map-mode-control select{width:100%!important;box-sizing:border-box;height:28px!important;min-height:28px!important;margin:0!important;font-size:12px!important;padding:2px!important}
 #mapUtilityRow{display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:3px;position:relative}
 #parcelBaseMap #placementDock #placementSettings,#mapExtraTools{position:static;margin:0!important;padding:0!important;border:0!important;min-width:0}
 #parcelBaseMap #placementDock #placementSettings>summary,#mapExtraTools>summary,#mapBuildingSelect{box-sizing:border-box;display:block;width:100%;height:27px;min-height:27px!important;margin:0!important;padding:5px!important;font:12px system-ui!important;line-height:16px!important;background:#edf5f1;border:1px solid #c1d7cc;border-radius:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
 #placementSettings>.placement-fields,#mapExtraTools>.map-extra-content{position:absolute!important;left:0;right:0;top:31px;z-index:40;max-height:280px;overflow:auto;box-sizing:border-box;padding:8px!important;background:white;border:1px solid #aac8b9;border-radius:6px;box-shadow:0 5px 16px #153e3930}
 #placementSettings:not([open])>.placement-fields,#mapExtraTools:not([open])>.map-extra-content{display:none!important}
 #mapExtraTools #mapToolsFold{position:sticky;top:0;z-index:3;display:block;width:100%;min-height:32px;margin:0 0 5px;padding:5px 10px;background:#125a4b;color:white;border:0;border-radius:4px;cursor:pointer;font-weight:700}
 #mapExtraTools p{font-size:12px!important;line-height:1.35!important;margin:5px 0!important}
 #mapExtraTools #roofScenarioReview{padding:0;border:0}#mapExtraTools .device-workspace-bar{margin:0!important}
 `;document.head.append(css);return true;
}
if(!compactMapTools()){const ready=new MutationObserver(()=>{if(compactMapTools())ready.disconnect();});ready.observe(document.body,{childList:true,subtree:true});}
