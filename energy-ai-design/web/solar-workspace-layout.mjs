// Reflow the existing solar design controls and views into a compact, persistent workbench.
// Existing design controls, calculations, and view nodes remain the same.
const start = () => {
  const main = document.querySelector('main');
  const map = document.getElementById('parcelBaseMap');
  const roof = document.getElementById('roofSurfaceDesign');
  const obstacles = document.getElementById('roofObstacleTools');
  const planner = document.getElementById('structurePlanner');
  const history = document.getElementById('parcelHistory');
  if (!main || !map || !roof || !planner || !planner.querySelector('.studio-properties') || !planner.querySelector('.studio-stage')) return false;
  if (document.getElementById('solarWorkbench')) return true;

  const workbench = document.createElement('div');
  workbench.id = 'solarWorkbench';
  workbench.setAttribute('aria-label', '태양광 설계 작업대');
  const anchor = history?.parentElement === main ? history : map;
  main.insertBefore(workbench, anchor.nextSibling);
  for (const node of [map, roof, ...(obstacles ? [obstacles] : []), planner]) workbench.append(node);

  const stage = planner.querySelector('.studio-stage');
  const sectionView = planner.querySelector('#layoutShapePreview');
  const scene = planner.querySelector('#structureScene');
  if (sectionView && scene && !planner.querySelector('.workbench-structure-views')) {
    const views = document.createElement('div');
    views.className = 'workbench-structure-views';
    views.setAttribute('aria-label', '구조 단면과 3D 배치');
    stage.insertBefore(views, scene);
    views.append(sectionView, scene);
  }

  const style = document.createElement('style');
  style.textContent = `
@media screen {
  #solarWorkbench{display:grid;grid-template-columns:minmax(300px,340px) minmax(0,1fr);grid-template-areas:"controls map" "controls roof" "controls obstacles" "controls structure";gap:7px 10px;align-items:start;width:100%;min-width:0;margin:6px 0 16px}
  #structurePlanner{display:contents!important}
  #structurePlanner>.studio-properties{grid-area:controls;position:sticky;top:6px;align-self:start;box-sizing:border-box;width:100%;max-height:calc(100svh - 12px);overflow:auto;overscroll-behavior:contain;background:#f4f8f6;border:1px solid #a9c8ba;border-radius:10px;padding:8px;scrollbar-gutter:stable;z-index:4}
  #parcelBaseMap{grid-area:map;min-width:0;margin:0!important;scroll-margin-top:5px;padding:8px!important}
  #roofSurfaceDesign{grid-area:roof;min-width:0;max-height:25svh;overflow:auto;overscroll-behavior:contain;scroll-margin-top:5px;padding:8px!important;margin:0!important}
  #roofObstacleTools{grid-area:obstacles;min-width:0;max-height:20svh;overflow:auto;scroll-margin-top:5px;padding:8px!important;margin:0!important}
  #structurePlanner>.studio-stage{grid-area:structure;position:relative!important;top:auto!important;align-self:start;min-width:0;width:100%;max-height:38svh;overflow:auto;overscroll-behavior:contain;margin:0!important;padding:8px!important;border:1px solid #b7cfc4;border-radius:10px;background:white}
  #parcelBaseMap>summary{font-size:15px;margin:0 0 4px}
  #parcelBaseMap #baseMapViewport{height:clamp(145px,18svh,205px)!important;min-height:145px;max-height:205px}
  #structurePlanner .workbench-structure-views{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:8px;align-items:stretch;min-width:0}
  #structurePlanner #layoutShapePreview,#structurePlanner #structureScene{box-sizing:border-box;min-width:0;width:100%;height:clamp(205px,27svh,275px)!important;min-height:205px;max-height:275px;margin:0!important;overflow:hidden}
  #structurePlanner #layoutShapePreview{padding:5px!important}
  #structurePlanner #layoutShapePreview h3{font-size:13px!important;margin:2px 4px!important}
  #structurePlanner #layoutShapePreview svg{height:calc(100% - 23px)!important;max-height:none!important}
  #structurePlanner #structureScene{background:#f7faf9}
  #structurePlanner #structureTable{max-height:18svh;overflow:auto}
  #structurePlanner .studio-stage>.struct-actions{position:sticky!important;top:0;background:white;z-index:5;padding:2px 0 6px}
  #structurePlanner .studio-properties details{background:white;margin:6px 0}
  #roofSurfaceDesign .roof-views{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
  #roofSurfaceDesign .roof-view{padding:4px}
  #roofSurfaceDesign .roof-view h4,#roofSurfaceDesign .roof-view p{margin:3px 0;font-size:12px}
  #roofSurfaceDesign .roof-view svg{height:clamp(95px,12svh,125px)!important;max-height:125px!important;object-fit:contain}
  #roofSurfaceDesign .roof-tables{gap:5px}
  #roofSurfaceDesign .roof-tables table{font-size:11px}
  #solarWorkbench :is(#parcelBaseMap,#roofSurfaceDesign,#roofObstacleTools,#structurePlanner) .workbench-focus-button{float:right;min-height:30px!important;padding:4px 9px!important;font-size:12px!important;line-height:1.2}
  body.solar-focus-active{overflow:hidden}
  body.solar-focus-active #solarWorkbench>.solar-focus:not([hidden]){position:fixed!important;inset:8px!important;z-index:1200!important;display:block!important;box-sizing:border-box;width:auto!important;height:auto!important;max-height:calc(100svh - 16px);overflow:auto;margin:0!important;padding:12px!important;background:#fff;border:2px solid #176550;border-radius:12px;box-shadow:0 0 0 100vmax #0c211db8}
  body.solar-focus-active #parcelBaseMap.solar-focus #baseMapViewport{height:calc(100svh - 125px)!important;max-height:none;min-height:240px}
  body.solar-focus-active #roofSurfaceDesign.solar-focus{max-height:calc(100svh - 16px)}
  body.solar-focus-active #roofSurfaceDesign.solar-focus .roof-view svg{height:auto!important;max-height:none!important}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus{position:fixed!important;inset:8px!important;z-index:1200!important;display:block!important;box-sizing:border-box;width:auto!important;height:auto!important;max-height:calc(100svh - 16px);overflow:auto;margin:0!important;padding:12px!important;background:#fff;border:2px solid #176550;border-radius:12px;box-shadow:0 0 0 100vmax #0c211db8}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus .workbench-structure-views{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus :is(#layoutShapePreview,#structureScene){height:calc(100svh - 220px)!important;max-height:none;min-height:260px}
}
@media(max-width:1099px){
  #solarWorkbench{grid-template-columns:minmax(260px,30vw) minmax(0,1fr);gap:6px}
  #structurePlanner>.studio-properties{max-height:calc(100svh - 10px);top:5px}
  #parcelBaseMap #baseMapViewport{height:clamp(140px,20svh,190px)!important;min-height:140px}
  #structurePlanner>.studio-stage{max-height:42svh}
  #structurePlanner .workbench-structure-views{grid-template-columns:1fr 1fr}
  #structurePlanner :is(#layoutShapePreview,#structureScene){height:clamp(190px,28svh,250px)!important;min-height:190px}
}
@media(max-width:700px){
  #solarWorkbench{display:flex;flex-direction:column;gap:7px}
  #structurePlanner>.studio-properties{order:-1;position:sticky;top:0;max-height:38svh;width:100%;z-index:20}
  #parcelBaseMap,#roofSurfaceDesign,#roofObstacleTools,#structurePlanner>.studio-stage{width:100%;max-width:100%}
  #parcelBaseMap #baseMapViewport{height:clamp(180px,27svh,260px)!important;min-height:180px}
  #roofSurfaceDesign{max-height:42svh}
  #structurePlanner>.studio-stage{max-height:58svh}
  #structurePlanner .workbench-structure-views{grid-template-columns:1fr}
  #structurePlanner :is(#layoutShapePreview,#structureScene){height:230px!important;min-height:210px}
  #roofSurfaceDesign .roof-views,#roofSurfaceDesign .roof-tables{grid-template-columns:1fr}
  #roofSurfaceDesign .roof-view svg{height:auto!important;max-height:210px!important}
  body.solar-focus-active #solarWorkbench>.solar-focus:not([hidden]){inset:4px!important;max-height:calc(100svh - 8px);padding:8px!important}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus{inset:4px!important;max-height:calc(100svh - 8px);padding:8px!important}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus .workbench-structure-views{grid-template-columns:1fr}
}
`;
  document.head.append(style);

  const focusTargets = [map, roof, stage];
  for (const target of focusTargets) {
    const heading = target.querySelector(':scope > summary') || target.querySelector(':scope > h2, :scope > h3') || target.querySelector(':scope > .struct-actions');
    if (!heading) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'workbench-focus-button';
    button.textContent = '확대 작업';
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `${target === map ? '지도' : target === roof ? '지붕 계산' : '구조 단면·3D'} 확대 작업`);
    button.addEventListener('click', event => {
      event.stopPropagation();
      const wasFocused = target.classList.contains('solar-focus');
      for (const pane of focusTargets) pane.classList.remove('solar-focus');
      const on = !wasFocused;
      if (on) target.classList.add('solar-focus');
      document.body.classList.toggle('solar-focus-active', on);
      for (const pane of focusTargets) {
        const paneButton = pane.querySelector('.workbench-focus-button');
        if (paneButton) {
          paneButton.setAttribute('aria-pressed', String(on && pane === target));
          paneButton.textContent = on && pane === target ? '전체 화면으로 돌아가기' : '확대 작업';
        }
      }
      if (on) window.dispatchEvent(new Event('resize'));
    });
    heading.append(button);
  }

  const closeFocus = () => {
    if (!document.body.classList.contains('solar-focus-active')) return;
    document.body.classList.remove('solar-focus-active');
    for (const pane of focusTargets) {
      pane.classList.remove('solar-focus');
      const button = pane.querySelector('.workbench-focus-button');
      if (button) { button.setAttribute('aria-pressed', 'false'); button.textContent = '확대 작업'; }
    }
    window.dispatchEvent(new Event('resize'));
  };
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeFocus(); });
  document.addEventListener('click', event => {
    if (!document.body.classList.contains('solar-focus-active')) return;
    const focused = focusTargets.find(pane => pane.classList.contains('solar-focus'));
    if (focused && !focused.contains(event.target)) closeFocus();
  });
  return true;
};

if (!start()) {
  const observer = new MutationObserver(() => { if (start()) observer.disconnect(); });
  observer.observe(document.documentElement, {childList:true, subtree:true});
  setTimeout(() => observer.disconnect(), 10000);
}
