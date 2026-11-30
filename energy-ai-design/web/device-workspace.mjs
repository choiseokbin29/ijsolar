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
if(fields){const settings=document.createElement('details'),summary=document.createElement('summary');settings.id='placementSettings';settings.append(summary);fields.before(settings);settings.append(fields);const phone=matchMedia('(max-width:700px)'),update=()=>{const v=id=>document.getElementById(id)?.value||'—';summary.textContent='패널 '+v('pvWidth')+'×'+v('pvLength')+'mm · '+v('pvWatts')+'W · '+v('pvTilt')+'° · 이격 '+v('pvSetback')+'m  (규격·각도 수정)';};settings.open=!phone.matches;phone.addEventListener('change',()=>{settings.open=!phone.matches;});dock.addEventListener('input',update);dock.addEventListener('change',update);window.addEventListener('solar-layout',update);document.getElementById('applyAngle')?.addEventListener('click',()=>{settings.open=true;},true);update();}
