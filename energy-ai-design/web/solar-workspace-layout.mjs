// Reflow the existing controls and views into one persistent solar design workbench.
// This module only moves existing DOM nodes and changes presentation; design logic is untouched.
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

  const style = document.createElement('style');
  style.textContent = `
@media screen {
  #solarWorkbench{display:grid;grid-template-columns:minmax(310px,365px) minmax(0,1fr);grid-template-areas:"controls map" "controls roof" "controls obstacles" "controls structure";gap:10px 12px;align-items:start;width:100%;min-width:0;margin:8px 0 18px}
  #structurePlanner{display:contents!important}
  #structurePlanner>.studio-properties{grid-area:controls;position:sticky;top:8px;align-self:start;box-sizing:border-box;width:100%;max-height:calc(100svh - 16px);overflow:auto;overscroll-behavior:contain;background:#f4f8f6;border:1px solid #a9c8ba;border-radius:10px;padding:9px;scrollbar-gutter:stable;z-index:4}
  #parcelBaseMap{grid-area:map;min-width:0;margin:0!important;scroll-margin-top:8px}
  #roofSurfaceDesign{grid-area:roof;min-width:0;scroll-margin-top:8px}
  #roofObstacleTools{grid-area:obstacles;min-width:0;scroll-margin-top:8px}
  #structurePlanner>.studio-stage{grid-area:structure;position:relative!important;top:auto!important;align-self:start;min-width:0;width:100%;margin:0!important}
  #parcelBaseMap #baseMapViewport{height:clamp(280px,36svh,440px)!important;min-height:280px;max-height:440px}
  #structurePlanner #structureScene{height:clamp(340px,42svh,500px)!important;min-height:340px;margin:0!important}
  #structurePlanner #structureTable{max-height:24svh}
  #structurePlanner .studio-stage>.struct-actions{position:relative!important;top:auto!important}
  #roofSurfaceDesign .roof-views{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  #roofSurfaceDesign .roof-view{padding:5px}
  #roofSurfaceDesign .roof-view svg{height:clamp(115px,16svh,180px);max-height:180px;object-fit:contain}
  #roofSurfaceDesign .roof-tables{gap:6px}
  #solarWorkbench :is(#parcelBaseMap,#roofSurfaceDesign,#roofObstacleTools,#structurePlanner) .workbench-focus-button{min-height:34px!important;padding:5px 10px!important;font-size:13px!important}
  body.solar-focus-active{overflow:hidden}
  body.solar-focus-active #solarWorkbench>.solar-focus:not([hidden]){position:fixed!important;inset:8px!important;z-index:1200!important;display:block!important;box-sizing:border-box;width:auto!important;height:auto!important;max-height:calc(100svh - 16px);overflow:auto;margin:0!important;padding:12px!important;background:#fff;border:2px solid #176550;border-radius:12px;box-shadow:0 0 0 100vmax #0c211db8}
  body.solar-focus-active #parcelBaseMap.solar-focus #baseMapViewport{height:calc(100svh - 175px)!important;max-height:none;min-height:240px}
  body.solar-focus-active #roofSurfaceDesign.solar-focus .roof-view svg{height:auto;max-height:none}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus{position:fixed!important;inset:8px!important;z-index:1200!important;display:block!important;box-sizing:border-box;width:auto!important;height:auto!important;max-height:calc(100svh - 16px);overflow:auto;margin:0!important;padding:12px!important;background:#fff;border:2px solid #176550;border-radius:12px;box-shadow:0 0 0 100vmax #0c211db8}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus #structureScene{height:calc(100svh - 170px)!important;max-height:none;min-height:260px}
}
@media(max-width:1099px){
  #solarWorkbench{grid-template-columns:minmax(265px,32vw) minmax(0,1fr);gap:8px}
  #structurePlanner>.studio-properties{max-height:calc(100svh - 12px);top:6px}
  #parcelBaseMap #baseMapViewport{height:clamp(260px,40svh,400px)!important;min-height:260px}
  #structurePlanner #structureScene{height:clamp(300px,40svh,420px)!important;min-height:300px}
}
@media(max-width:700px){
  #solarWorkbench{display:flex;flex-direction:column;gap:8px}
  #structurePlanner>.studio-properties{order:-1;position:sticky;top:0;max-height:45svh;width:100%;z-index:20}
  #parcelBaseMap,#roofSurfaceDesign,#roofObstacleTools,#structurePlanner>.studio-stage{width:100%;max-width:100%}
  #parcelBaseMap #baseMapViewport{height:clamp(250px,44svh,420px)!important;min-height:250px}
  #structurePlanner #structureScene{height:clamp(280px,46svh,440px)!important;min-height:280px}
  #roofSurfaceDesign .roof-views,#roofSurfaceDesign .roof-tables{grid-template-columns:1fr}
  #roofSurfaceDesign .roof-view svg{height:auto;max-height:260px}
  body.solar-focus-active #solarWorkbench>.solar-focus:not([hidden]){inset:4px!important;max-height:calc(100svh - 8px);padding:8px!important}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus{inset:4px!important;max-height:calc(100svh - 8px);padding:8px!important}
}
}
`;
  document.head.append(style);

  const stage = planner.querySelector('.studio-stage');
  const focusTargets = [map, roof, stage];
  for (const target of focusTargets) {
    const heading = target.querySelector(':scope > summary') || target.querySelector(':scope > h2, :scope > h3') || target.querySelector(':scope > .struct-actions');
    if (!heading) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'workbench-focus-button';
    button.textContent = '확대 작업';
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `${target === map ? '지도' : target === roof ? '지붕 계산' : '3D 구조물'} 확대 작업`);
    button.addEventListener('click', event => {
      event.stopPropagation();
      const wasFocused = target.classList.contains('solar-focus');
      for (const pane of focusTargets) pane.classList.remove('solar-focus');
      const on = !wasFocused;
      if (on) target.classList.add('solar-focus');
      document.body.classList.toggle('solar-focus-active', on);
      for (const pane of focusTargets) pane.querySelector('.workbench-focus-button')?.setAttribute('aria-pressed', String(on && pane === target));
      button.textContent = on ? '전체 화면으로 돌아가기' : '확대 작업';
      if (on) window.dispatchEvent(new Event('resize'));
    });
    if (heading.classList.contains('struct-actions')) heading.prepend(button);
    else {
      heading.append(button);
      button.style.float = 'right';
    }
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
