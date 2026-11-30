// Reflow the existing solar design controls and views into a compact, persistent workbench.
// Existing design controls, calculations, and view nodes remain the same.
const start = () => {
  const main = document.querySelector('main');
  const map = document.getElementById('parcelBaseMap');
  const roof = document.getElementById('roofSurfaceDesign');
  const obstacles = document.getElementById('roofObstacleTools');
  const planner = document.getElementById('structurePlanner');
  const history = document.getElementById('parcelHistory');
  const workspaceTabs = document.getElementById('workspaceTabs');
  const studioNav = main?.querySelector('.studio-nav');
  if (!main || !map || !roof || !planner || !planner.querySelector('.studio-properties') || !planner.querySelector('.studio-stage')) return false;
  if (document.getElementById('solarWorkbench')) return true;

  const workbench = document.createElement('div');
  workbench.id = 'solarWorkbench';
  workbench.setAttribute('aria-label', '태양광 설계 작업대');
  const anchor = history?.parentElement === main ? history : map;
  main.insertBefore(workbench, anchor.nextSibling);
  const menu = document.createElement('aside');
  menu.className = 'solar-workbench-menu';
  menu.setAttribute('aria-label', '주요 메뉴');
  workbench.append(menu);
  if (workspaceTabs) menu.append(workspaceTabs);
  if (studioNav) menu.append(studioNav);
  const roofPane = document.createElement('div');
  roofPane.className = 'workbench-roof-pane';
  roofPane.setAttribute('aria-label', '지붕 면적 계산과 장애물');
  const roofPaneTitle = document.createElement('h3');
  roofPaneTitle.className = 'workbench-pane-title';
  roofPaneTitle.textContent = '② 지붕 면적 · 경사 적용 · 2D/3D 확인';
  roofPane.append(roofPaneTitle);
  const mapHeading = map.querySelector(':scope > summary');
  if (mapHeading) mapHeading.firstChild.textContent = '① 위성 지도 · 건물 기준선 · 패널 배치';
  workbench.append(map, roofPane, planner);
  roofPane.append(roof);
  if (obstacles) roofPane.append(obstacles);

  // The existing calculated comparison and tier table belong with the roof
  // views they describe. Move their original nodes so their handlers survive.
  const comparisonDetails = () => {
    let moved = false;
    for (const id of ['slComparison', 'slRowsTable']) {
      const content = planner.querySelector(`#${id}`);
      const details = content?.closest('details');
      if (details && details.parentElement !== roofPane) {
        roofPane.append(details);
        moved = true;
      }
    }
    return moved;
  };
  comparisonDetails();

  const stage = planner.querySelector('.studio-stage');
  const stageTitle = document.createElement('h3');
  stageTitle.className = 'workbench-pane-title';
  stageTitle.textContent = '③ 구조 단면 · 3D 구조물 배치';
  if (!stage.querySelector('.workbench-pane-title')) stage.prepend(stageTitle);
  const sectionView = planner.querySelector('#layoutShapePreview');
  const scene = planner.querySelector('#structureScene');
  if (sectionView && scene && !planner.querySelector('.workbench-structure-views')) {
    const views = document.createElement('div');
    views.className = 'workbench-structure-views';
    views.setAttribute('aria-label', '구조 단면과 3D 배치');
    stage.insertBefore(views, scene);
    views.append(sectionView, scene);
  }

  const output = document.createElement('section');
  output.className = 'workbench-output';
  output.setAttribute('aria-label', '설계 상태와 출력');
  output.innerHTML = '<strong>설계 상태 · 출력</strong><div class="workbench-output-values"><span id="workbenchPvStatus">주소와 설계를 선택하면 현재 결과가 표시됩니다.</span><span id="workbenchOutputStatus"></span></div>';
  workbench.append(output);
  const outputStats = output.querySelector('#workbenchPvStatus');
  const outputStatus = output.querySelector('#workbenchOutputStatus');
  const syncOutput = () => {
    const stats = document.getElementById('pvStats');
    const status = document.getElementById('proposalDownloadStatus') || document.getElementById('stepStatus');
    if (stats?.textContent.trim()) outputStats.textContent = stats.textContent.trim();
    if (status?.textContent.trim()) outputStatus.textContent = status.textContent.trim();
  };
  syncOutput();
  const outputObserver = new MutationObserver(syncOutput);
  for (const id of ['pvStats', 'proposalDownloadStatus', 'stepStatus']) {
    const node = document.getElementById(id);
    if (node) outputObserver.observe(node, {childList:true,subtree:true,characterData:true});
  }
  const proposalButton = document.getElementById('customerProposalMake');
  if (proposalButton && !output.contains(proposalButton)) output.append(proposalButton);

  const style = document.createElement('style');
  style.textContent = `
@media screen {
  #solarWorkbench{display:grid;grid-template-columns:minmax(145px,175px) minmax(250px,290px) minmax(0,1fr) minmax(0,1fr);grid-template-areas:"nav controls map roof" "nav controls structure structure" "nav controls output output";grid-template-rows:minmax(300px,39svh) minmax(265px,37svh) auto;gap:8px 10px;align-items:stretch;width:100%;min-width:0;margin:6px 0 16px}
  #solarWorkbench>.solar-workbench-menu{grid-area:nav;position:sticky;top:6px;align-self:start;box-sizing:border-box;width:100%;max-height:calc(100svh - 12px);overflow:auto;padding:7px;background:#123e35;border-radius:10px;z-index:5}
  #solarWorkbench #workspaceTabs,#solarWorkbench .studio-nav{display:flex!important;flex-direction:column;align-items:stretch;gap:6px;margin:0 0 8px;padding:0;background:transparent;border:0}
  #solarWorkbench #workspaceTabs button,#solarWorkbench #workspaceTabs a,#solarWorkbench .studio-nav button{display:block;width:100%!important;min-height:38px;padding:7px 8px;border:1px solid #c8d9d1;border-radius:7px;background:#fff;color:#123e35;text-align:left;text-decoration:none;font-size:13px;line-height:1.25;white-space:normal}
  #solarWorkbench #workspaceTabs button[aria-pressed="true"]{background:#dcece5;border-color:#8db4a3;font-weight:750}
  #solarWorkbench #workspaceTabs a{font-weight:700}
  #structurePlanner{display:contents!important}
  #structurePlanner>.studio-properties{grid-area:controls;position:sticky;top:6px;align-self:start;box-sizing:border-box;width:100%;max-height:calc(100svh - 12px);overflow:auto;overscroll-behavior:contain;background:#f4f8f6;border:1px solid #a9c8ba;border-radius:10px;padding:8px;scrollbar-gutter:stable;z-index:4}
  #parcelBaseMap{grid-area:map;min-width:0;max-height:46svh;overflow:auto;overscroll-behavior:contain;margin:0!important;scroll-margin-top:5px;padding:8px!important}
  #solarWorkbench>.workbench-roof-pane{grid-area:roof;display:flex;flex-direction:column;gap:6px;min-width:0;max-height:46svh;overflow:auto;overscroll-behavior:contain;border:1px solid #b7cfc4;border-radius:10px;padding:7px;background:white}
  #solarWorkbench .workbench-pane-title{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0;padding:2px 4px;color:#123e35;font-size:14px;line-height:1.3}
  #solarWorkbench>.workbench-roof-pane>.workbench-pane-title{position:sticky;top:-7px;z-index:3;background:#fff;padding:5px 4px}
  #solarWorkbench .workbench-roof-pane>details{min-width:0;margin:0;border-top:1px solid #d5e4dd;padding:5px 2px}
  #solarWorkbench .workbench-roof-pane>details>.sl-scroll{max-height:16svh;overflow:auto}
  #solarWorkbench .workbench-roof-pane>details table{min-width:740px;border-collapse:collapse;font-size:11px}
  #solarWorkbench .workbench-roof-pane>details th,#solarWorkbench .workbench-roof-pane>details td{padding:4px;border:1px solid #bed5ca;white-space:nowrap}
  #roofSurfaceDesign{min-width:0;max-height:none;overflow:visible;scroll-margin-top:5px;padding:2px!important;margin:0!important;border:0!important}
  #roofObstacleTools{min-width:0;max-height:none;overflow:visible;scroll-margin-top:5px;padding:6px!important;margin:0!important}
  #structurePlanner>.studio-stage{grid-area:structure;position:relative!important;top:auto!important;align-self:stretch;min-width:0;width:100%;height:100%;max-height:37svh;overflow:auto;overscroll-behavior:contain;margin:0!important;padding:8px!important;border:1px solid #b7cfc4;border-radius:10px;background:white}
  #solarWorkbench>.workbench-output{grid-area:output;display:flex;align-items:center;gap:12px;min-width:0;padding:7px 10px;border:1px solid #b7cfc4;border-radius:9px;background:#f4f8f6;font-size:12px}
  #solarWorkbench .workbench-output-values{display:flex;align-items:center;justify-content:space-between;gap:10px;flex:1;min-width:0}
  #solarWorkbench .workbench-output-values span{min-width:0;max-height:3.2em;overflow:auto}
  #solarWorkbench #customerProposalMake{flex:none;min-height:32px;padding:5px 9px!important;font-size:12px!important}
  #parcelBaseMap>summary{font-size:15px;margin:0 0 4px}
  #parcelBaseMap #baseMapViewport{height:clamp(250px,39svh,390px)!important;min-height:250px;max-height:390px}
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
  #roofSurfaceDesign .roof-view svg{height:clamp(80px,12svh,115px)!important;max-height:115px!important;object-fit:contain}
  #roofSurfaceDesign .roof-tables{gap:5px}
  #roofSurfaceDesign .roof-tables table{font-size:11px}
  #solarWorkbench :is(#parcelBaseMap,#roofSurfaceDesign,#roofObstacleTools,#structurePlanner) .workbench-focus-button{float:right;min-height:30px!important;padding:4px 9px!important;font-size:12px!important;line-height:1.2}
  body.solar-focus-active{overflow:hidden}
  body.solar-focus-active #solarWorkbench>.solar-focus:not([hidden]){position:fixed!important;inset:8px!important;z-index:1200!important;display:block!important;box-sizing:border-box;width:auto!important;height:auto!important;max-height:calc(100svh - 16px);overflow:auto;margin:0!important;padding:12px!important;background:#fff;border:2px solid #176550;border-radius:12px;box-shadow:0 0 0 100vmax #0c211db8}
  body.solar-focus-active #parcelBaseMap.solar-focus #baseMapViewport{height:calc(100svh - 125px)!important;max-height:none;min-height:240px}
  body.solar-focus-active #solarWorkbench>.workbench-roof-pane.solar-focus{display:block}
  body.solar-focus-active #roofSurfaceDesign.solar-focus{max-height:calc(100svh - 16px)}
  body.solar-focus-active #roofSurfaceDesign.solar-focus .roof-view svg{height:auto!important;max-height:none!important}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus{position:fixed!important;inset:8px!important;z-index:1200!important;display:block!important;box-sizing:border-box;width:auto!important;height:auto!important;max-height:calc(100svh - 16px);overflow:auto;margin:0!important;padding:12px!important;background:#fff;border:2px solid #176550;border-radius:12px;box-shadow:0 0 0 100vmax #0c211db8}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus .workbench-structure-views{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus :is(#layoutShapePreview,#structureScene){height:calc(100svh - 220px)!important;max-height:none;min-height:260px}
}
@media(max-width:1099px){
  #solarWorkbench{grid-template-columns:minmax(125px,155px) minmax(220px,260px) minmax(0,1fr);grid-template-areas:"nav controls map" "nav controls roof" "nav controls structure" "nav controls output";grid-template-rows:minmax(250px,34svh) minmax(250px,34svh) minmax(250px,34svh) auto;gap:6px}
  #structurePlanner>.studio-properties{max-height:calc(100svh - 10px);top:5px}
  #parcelBaseMap{max-height:34svh}
  #parcelBaseMap #baseMapViewport{height:clamp(200px,29svh,300px)!important;min-height:200px}
  #solarWorkbench>.workbench-roof-pane{max-height:34svh}
  #structurePlanner>.studio-stage{height:auto;max-height:34svh}
  #structurePlanner .workbench-structure-views{grid-template-columns:1fr 1fr}
  #structurePlanner :is(#layoutShapePreview,#structureScene){height:clamp(175px,26svh,230px)!important;min-height:175px}
}
@media(max-width:700px){
  #solarWorkbench{display:flex;flex-direction:column;gap:7px}
  #solarWorkbench>.workbench-output{flex-wrap:wrap}
  #solarWorkbench .workbench-output-values{flex:1 1 100%;flex-direction:column;align-items:flex-start}
  #solarWorkbench>.solar-workbench-menu{position:sticky;top:0;max-height:18svh;width:100%;overflow:auto}
  #solarWorkbench #workspaceTabs,#solarWorkbench .studio-nav{flex-direction:row;flex-wrap:wrap}
  #solarWorkbench #workspaceTabs button,#solarWorkbench #workspaceTabs a,#solarWorkbench .studio-nav button{width:auto!important;flex:1 1 44%;text-align:center}
  #structurePlanner>.studio-properties{order:-1;position:sticky;top:0;max-height:38svh;width:100%;z-index:20}
  #parcelBaseMap,#roofSurfaceDesign,#roofObstacleTools,#structurePlanner>.studio-stage,#solarWorkbench>.workbench-roof-pane{width:100%;max-width:100%}
  #parcelBaseMap #baseMapViewport{height:clamp(180px,27svh,260px)!important;min-height:180px}
  #solarWorkbench>.workbench-roof-pane{max-height:42svh}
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

  const focusTargets = [map, roofPane, stage];
  for (const target of focusTargets) {
    const heading = target === roofPane ? roofPaneTitle : target.querySelector(':scope > summary') || target.querySelector(':scope > h2, :scope > h3') || target.querySelector(':scope > .struct-actions');
    if (!heading) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'workbench-focus-button';
    button.textContent = '확대 작업';
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `${target === map ? '지도' : target === roofPane ? '지붕 계산' : '구조 단면·3D'} 확대 작업`);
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
