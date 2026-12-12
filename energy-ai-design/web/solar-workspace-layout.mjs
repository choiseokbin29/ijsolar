import {installSvgNavigation,workspaceControl} from './viewport-navigation.mjs';
// Reflow the existing solar design controls and views into a compact, persistent workbench.
// Existing design controls, calculations, and view nodes remain the same.
const start = () => {
  const main = document.querySelector('main');
  const map = document.getElementById('parcelBaseMap');
  const roof = document.getElementById('roofSurfaceDesign');
  const obstacles = document.getElementById('roofObstacleTools');
  const planner = document.getElementById('structurePlanner');
  const history = document.getElementById('parcelHistory');
  const studioNav = main?.querySelector('.studio-nav');
  if (!main || !map || !roof || !planner || !planner.querySelector('.studio-properties') || !planner.querySelector('.studio-stage')) return false;
  if (document.getElementById('solarWorkbench')) return true;

  const workbench = document.createElement('div');
  workbench.id = 'solarWorkbench';
  workbench.setAttribute('aria-label', '태양광 설계 작업대');
  const anchor = history?.parentElement === main ? history : map;
  main.insertBefore(workbench, anchor.nextSibling);
  // Keep the original work-step navigation at the top of the page.
  if (studioNav) studioNav.setAttribute('aria-label', '상단 설계 단계 메뉴');
  const roofPane = document.createElement('div');
  roofPane.className = 'workbench-roof-pane';
  roofPane.setAttribute('aria-label', '지붕 면적 계산과 장애물');
  const roofPaneTitle = document.createElement('h3');
  roofPaneTitle.className = 'workbench-pane-title';
  roofPaneTitle.textContent = '② 지붕과 패널 배치 결과';
  roofPane.append(roofPaneTitle);
  const mapHeading = map.querySelector(':scope > summary');
  if (mapHeading) mapHeading.firstChild.textContent = '① 위성 지도 · 건물 기준선 · 패널 배치';
  workbench.append(map, roofPane, planner);
  const live=document.createElement('div');
  live.id='roofLiveCount';live.setAttribute('role','status');
  const tools=document.createElement('div');
  tools.id='roofQuickTools';
  roofPaneTitle.append(live,tools);
  roofPane.append(roof);
  const panels=[];
  function addTool(label,body){
    if(!body)return;
    const button=document.createElement('button');
    button.type='button';button.textContent=label;
    button.setAttribute('aria-controls',body.id);
    button.setAttribute('aria-expanded','false');
    tools.append(button);
    const box=document.createElement('div');
    box.className='roof-tool-box';box.hidden=true;
    box.append(body);roofPane.insertBefore(box,roof);
    panels.push({button,box});
    button.onclick=()=>{
      const open=box.hidden;
      for(const entry of panels){
        entry.box.hidden=entry.box!==box||!open;
        entry.button.setAttribute('aria-expanded',String(!entry.box.hidden));
      }
      roofPane.scrollTop=0;
      if(!open)return;
      if(body!==obstacles&&!body.children.length)body.textContent='패널 배치 후 다시 계산하면 결과가 표시됩니다.';
    };
  }
  addTool('장애물·통로 제외',obstacles);
  for(const [id,label] of [['slComparison','12가지 배치 비교'],['slRowsTable','높이·장수·이격']]){
    const body=document.getElementById(id),details=body?.closest('details');
    if(body){addTool(label,body);details?.remove();}
  }
  window.dispatchEvent(new Event('roof-count-ready'));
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
  #solarWorkbench>.workbench-roof-pane>.workbench-pane-title{flex-wrap:wrap;gap:3px;flex:none}
  #roofLiveCount,#roofQuickTools{order:2;flex:0 0 100%;box-sizing:border-box}
  #roofLiveCount{clear:both;padding:6px;background:#e5f5ee;color:#064f40;font-size:14px;line-height:1.4;margin:4px 0}
  #roofQuickTools{display:flex;gap:3px;flex-wrap:wrap}
  #roofQuickTools button{flex:1 1 auto;font-size:12px;min-height:30px;white-space:nowrap;padding:4px 6px;border:1px solid #297464;background:#f3faf6;color:#125847}
  #roofQuickTools button[aria-expanded=true]{background:#115947;color:white}
  #solarWorkbench .roof-tool-box{flex:none;max-height:30vh;overflow:auto;font-size:12px}
  .roof-tool-box[hidden]{display:none!important}
  .roof-tool-box table{border-collapse:collapse;min-width:700px;font-size:12px}
  .roof-tool-box :is(td,th){border:1px solid #bdd6ce;padding:4px;white-space:nowrap}

@media screen {
  #solarWorkbench{display:grid;grid-template-columns:minmax(0,1fr) minmax(150px,180px) minmax(0,1fr) minmax(0,1fr);grid-template-areas:"map controls roof structure" "output output output output";grid-template-rows:minmax(650px,72svh) auto;gap:8px 10px;align-items:stretch;width:100%;min-width:0;margin:6px 0 16px}
  main>.studio-nav{display:flex!important;flex-direction:row;flex-wrap:nowrap;gap:6px;margin:4px 0 8px;padding:6px;background:#123e35;border-radius:8px;overflow-x:auto;scrollbar-width:thin}
  main>.studio-nav button{flex:1 0 max-content;min-width:80px;min-height:28px;padding:3px 6px;border:1px solid #c8d9d1;border-radius:7px;background:#fff;color:#123e35;text-align:center;font-size:13px;line-height:1.2;white-space:nowrap}
  #workspaceTabs{display:flex!important;flex-wrap:nowrap;gap:6px;margin:4px 0;padding:0}
  #workspaceTabs button,#workspaceTabs a{min-height:34px;padding:5px 10px;font-size:13px}
  #structurePlanner{display:contents!important}
  #structurePlanner>.studio-properties{grid-area:controls;position:sticky;top:6px;align-self:start;box-sizing:border-box;width:100%;max-height:calc(100svh - 12px);overflow:auto;overscroll-behavior:contain;background:#f4f8f6;border:1px solid #a9c8ba;border-radius:10px;padding:8px;scrollbar-gutter:stable;z-index:4}
  #parcelBaseMap{grid-area:map;min-width:0;max-height:46svh;overflow:auto;overscroll-behavior:contain;margin:0!important;scroll-margin-top:5px;padding:8px!important}
  #solarWorkbench>.workbench-roof-pane{grid-area:roof;display:flex;flex-direction:column;gap:6px;min-width:0;max-height:72svh;overflow:auto;overscroll-behavior:contain;border:1px solid #b7cfc4;border-radius:10px;padding:7px;background:white}
  #solarWorkbench .workbench-pane-title{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0;padding:2px 4px;color:#123e35;font-size:14px;line-height:1.3}
  #solarWorkbench>.workbench-roof-pane>.workbench-pane-title{position:sticky;top:-7px;z-index:3;background:#fff;padding:5px 4px}
  #solarWorkbench .workbench-roof-pane>details{min-width:0;margin:0;border-top:1px solid #d5e4dd;padding:5px 2px}
  #solarWorkbench .workbench-roof-pane>details>.sl-scroll{max-height:16svh;overflow:auto}
  #solarWorkbench .workbench-roof-pane>details table{min-width:740px;border-collapse:collapse;font-size:11px}
  #solarWorkbench .workbench-roof-pane>details th,#solarWorkbench .workbench-roof-pane>details td{padding:4px;border:1px solid #bed5ca;white-space:nowrap}
  #roofSurfaceDesign{min-width:0;max-height:none;overflow:visible;scroll-margin-top:5px;padding:2px!important;margin:0!important;border:0!important}
  #roofObstacleTools{min-width:0;max-height:none;overflow:visible;scroll-margin-top:5px;padding:6px!important;margin:0!important}
  #structurePlanner>.studio-stage{grid-area:structure;position:relative!important;top:auto!important;align-self:stretch;min-width:0;width:100%;height:100%;max-height:72svh;overflow:auto;overscroll-behavior:contain;margin:0!important;padding:8px!important;border:1px solid #b7cfc4;border-radius:10px;background:white}
  #solarWorkbench>.workbench-output{grid-area:output;display:flex;align-items:center;gap:12px;min-width:0;padding:7px 10px;border:1px solid #b7cfc4;border-radius:9px;background:#f4f8f6;font-size:12px}
  #solarWorkbench .workbench-output-values{display:flex;align-items:center;justify-content:space-between;gap:10px;flex:1;min-width:0}
  #solarWorkbench .workbench-output-values span{min-width:0;max-height:3.2em;overflow:auto}
  #solarWorkbench #customerProposalMake{flex:none;min-height:32px;padding:5px 9px!important;font-size:12px!important}
  #parcelBaseMap>summary{font-size:15px;margin:0 0 4px}
  #parcelBaseMap #baseMapViewport{height:clamp(280px,48svh,510px)!important;min-height:280px;max-height:510px}
  #structurePlanner .workbench-structure-views{display:block;min-width:0}
  #structurePlanner #layoutShapePreview{display:none!important}
  #structurePlanner #structureScene{display:block;box-sizing:border-box;min-width:0;width:100%;height:clamp(380px,54svh,620px)!important;min-height:380px;max-height:620px;margin:0!important;overflow:hidden}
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
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus .workbench-structure-views{display:block}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus #structureScene{height:calc(100svh - 220px)!important;max-height:none;min-height:360px}
}
@media(max-width:1199px){
  main>.studio-nav{flex-wrap:wrap}
  main>.studio-nav button{flex:1 1 150px}
  #solarWorkbench{grid-template-columns:minmax(0,1fr) minmax(150px,180px);grid-template-areas:"map controls" "roof controls" "structure controls" "output output";grid-template-rows:minmax(300px,38svh) minmax(300px,38svh) minmax(440px,60svh) auto;gap:7px}
  #structurePlanner>.studio-properties{max-height:calc(100svh - 10px);top:5px}
  #parcelBaseMap{max-height:38svh}
  #parcelBaseMap #baseMapViewport{height:clamp(220px,31svh,360px)!important;min-height:220px}
  #solarWorkbench>.workbench-roof-pane{max-height:38svh}
  #structurePlanner>.studio-stage{height:auto;max-height:60svh}
  #structurePlanner #structureScene{height:clamp(340px,48svh,500px)!important;min-height:340px;max-height:500px}
}
@media(max-width:700px){
  #solarWorkbench{display:flex;flex-direction:column;gap:7px}
  #parcelBaseMap{order:0}#solarWorkbench>.workbench-roof-pane{order:2}#structurePlanner>.studio-stage{order:3}#solarWorkbench>.workbench-output{order:4}
  #solarWorkbench>.workbench-output{flex-wrap:wrap}
  #solarWorkbench .workbench-output-values{flex:1 1 100%;flex-direction:column;align-items:flex-start}
  main>.studio-nav{position:relative;top:auto;flex-wrap:wrap;max-height:none}
  main>.studio-nav button{flex:1 1 30%;min-width:75px;font-size:12px}
  #workspaceTabs{flex-wrap:wrap}
  #structurePlanner>.studio-properties{order:1;position:relative;top:auto;max-height:44svh;width:100%;z-index:2}
  #parcelBaseMap,#roofSurfaceDesign,#roofObstacleTools,#structurePlanner>.studio-stage,#solarWorkbench>.workbench-roof-pane{width:100%;max-width:100%}
  #parcelBaseMap #baseMapViewport{height:clamp(180px,27svh,260px)!important;min-height:180px}
  #solarWorkbench>.workbench-roof-pane{max-height:42svh}
  #structurePlanner>.studio-stage{max-height:58svh}
  #structurePlanner .workbench-structure-views{display:block}
  #structurePlanner #structureScene{height:clamp(320px,48svh,460px)!important;min-height:320px;max-height:460px}
  #roofSurfaceDesign .roof-views,#roofSurfaceDesign .roof-tables{grid-template-columns:1fr}
  #roofSurfaceDesign .roof-view svg{height:auto!important;max-height:210px!important}
  body.solar-focus-active #solarWorkbench>.solar-focus:not([hidden]){inset:4px!important;max-height:calc(100svh - 8px);padding:8px!important}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus{inset:4px!important;max-height:calc(100svh - 8px);padding:8px!important}
  body.solar-focus-active #structurePlanner>.studio-stage.solar-focus .workbench-structure-views{display:block}
}
`;
  style.textContent+=`
  @media screen {
  #solarWorkbench #structurePlanner>.studio-properties{padding:5px;max-height:72svh;position:relative;top:0;align-self:stretch}
  #solarWorkbench .studio-properties #shadowLayoutWorkshop{padding:5px;margin:0 0 4px;border-width:1px}
  #solarWorkbench .studio-properties #shadowLayoutWorkshop h3{font-size:12px;margin:2px 0 5px;line-height:1.2}
  #solarWorkbench .studio-properties :is(.sl-fields,.struct-fields){gap:4px;padding:3px}
  #solarWorkbench .studio-properties label{font-size:11px!important;gap:2px!important;margin:0!important;min-width:0;flex-basis:100%}
  #solarWorkbench .studio-properties :is(select,input:not([type=checkbox])){box-sizing:border-box;min-height:26px!important;height:26px;font-size:12px!important;padding:2px 4px!important;max-width:100%;min-width:0}
  #solarWorkbench .studio-properties button{min-height:26px!important;font-size:11px!important;padding:3px 5px!important;line-height:1.15}
  #solarWorkbench .studio-properties p{font-size:11px;line-height:1.25;margin:4px 0}
  #solarWorkbench .studio-properties details{padding:4px;margin:3px 0}#solarWorkbench .studio-properties summary{font-size:11px}
  #solarWorkbench .workbench-pane-title,#parcelBaseMap>summary{font-size:12px!important;line-height:1.2}
  #solarWorkbench :is(.struct-actions,.roof-actions){gap:3px;padding:3px!important}
  #solarWorkbench .studio-stage button{min-height:26px!important;padding:3px 5px!important;font-size:11px!important}
  #solarWorkbench .workbench-focus-button{min-height:24px!important;padding:2px 5px!important;font-size:11px!important}
  }
  @media(max-width:700px){#solarWorkbench #structurePlanner>.studio-properties{max-height:38svh}}
  `;
  style.textContent+=`
  /* Mobile panes flow with the document: short fixed caps clipped the map
     beneath its toolbar and let the settings pane appear over that map. */
  @media screen and (max-width:700px){
    body main #solarWorkbench{display:flex;flex-direction:column;height:auto;min-height:0;grid-template-rows:none;gap:8px}
    body main #solarWorkbench #parcelBaseMap:not(.solar-focus),
    body main #solarWorkbench>.workbench-roof-pane:not(.solar-focus),
    body main #solarWorkbench #structurePlanner>.studio-stage:not(.solar-focus),
    body main #solarWorkbench #structurePlanner>.studio-properties{position:relative!important;top:auto!important;max-height:none!important;height:auto;min-height:0;overflow:visible!important;flex:none;box-sizing:border-box;width:100%;margin:0!important}
    body main #solarWorkbench #parcelBaseMap #baseMapViewport{height:clamp(320px,55svh,560px)!important;min-height:320px!important;max-height:none!important}
    body main #solarWorkbench #parcelBaseMap.solar-focus #baseMapViewport{height:calc(100svh - 180px)!important;min-height:200px!important}
    body main #solarWorkbench #parcelBaseMap .design-toolbar{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:3px!important}
    body main #solarWorkbench #parcelBaseMap .design-toolbar>.map-mode-control{grid-column:auto!important;padding:0!important}
    body main #solarWorkbench #parcelBaseMap .design-toolbar>button,
    body main #solarWorkbench #parcelBaseMap .design-toolbar>label,
    body main #solarWorkbench #parcelBaseMap .design-toolbar .map-mode-control select{height:34px!important;min-height:34px!important;font-size:12px!important;white-space:nowrap!important;padding:3px!important}
    body main #solarWorkbench #parcelBaseMap #mapUtilityRow :is(summary,select){height:32px!important;min-height:32px!important;font-size:12px!important;white-space:nowrap!important}
    body main #solarWorkbench #parcelBaseMap #baseMapControls :is(button,select){min-height:32px!important;padding:3px 6px!important;font-size:12px!important}
    body main #solarWorkbench #mapUtilityRow .placement-fields,
    body main #solarWorkbench #mapUtilityRow .map-extra-content{top:36px!important;max-height:45svh}
    body main #solarWorkbench #placementSettings:not([open])>.placement-fields{display:none!important}
    body main #solarWorkbench .workbench-roof-pane #roofSurfaceDesign,
    body main #solarWorkbench .workbench-roof-pane #roofObstacleTools{max-height:none!important;height:auto;overflow:visible}
    body main #solarWorkbench #structurePlanner .studio-stage #structureScene{height:clamp(320px,52svh,560px)!important;min-height:320px!important;max-height:none!important}
    body main #solarWorkbench #mobileStructureSettings{border:0;padding:0!important;margin:0!important}
    body main #solarWorkbench #mobileStructureSettings>summary{display:block;padding:8px!important;min-height:36px;cursor:pointer;font-weight:700;background:#e5f0eb;border-radius:6px}
    body main #solarWorkbench #mobileStructureSettings:not([open])>.mobile-settings-content{display:none!important}
    body main #solarWorkbench #mobileStructureSettings>.mobile-settings-content{padding:4px;max-height:none;overflow:visible}
  }
  @media screen and (min-width:701px){#mobileStructureSettings>summary{display:none}#mobileStructureSettings{display:block;border:0;padding:0!important;margin:0!important}}
  `;
  document.head.append(style);
  const properties=planner.querySelector('.studio-properties'),mobileSettings=document.createElement('details'),mobileSummary=document.createElement('summary'),settingsContent=document.createElement('div');
  mobileSettings.id='mobileStructureSettings';mobileSummary.textContent='공통 설정 · 배열·높이·부재 (펼치기/접기)';settingsContent.className='mobile-settings-content';
  for(const child of [...properties.childNodes])settingsContent.append(child);
  mobileSettings.append(mobileSummary,settingsContent);properties.append(mobileSettings);
  new MutationObserver(()=>{for(const node of [...properties.childNodes])if(node!==mobileSettings)settingsContent.append(node);}).observe(properties,{childList:true});
  const smallScreen=matchMedia('(max-width:700px)'),syncSettings=()=>{mobileSettings.open=!smallScreen.matches;};syncSettings();smallScreen.addEventListener('change',syncSettings);

  const compactSettings=()=>{const root=document.getElementById('shadowLayoutWorkshop');if(!root||root.querySelector('.layout-help'))return !!root;const details=document.createElement('details');details.className='layout-help';details.innerHTML='<summary>배치 기준 설명</summary>';for(const p of [...root.children].filter(n=>n.tagName==='P'&&!n.id&&!n.hasAttribute('role')))details.append(p);root.append(details);return true;};
  if(!compactSettings()){const observer=new MutationObserver(()=>{if(compactSettings())observer.disconnect();});observer.observe(planner,{childList:true,subtree:true});}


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
    target.addEventListener('dblclick',event=>{
      if(workspaceControl(event.target))return;
      const map=event.target.closest('#baseMapViewport');
      if(map&&map.dataset.outlineFinished){
        delete map.dataset.outlineFinished;
        event.preventDefault();event.stopPropagation();return;
      }
      if(map?.classList.contains('roof-picking')){
        event.preventDefault();event.stopPropagation();return;
      }
      event.preventDefault();event.stopPropagation();
      window.dispatchEvent(new Event('workspace-surface-doubleclick'));
      button.click();
      window.dispatchEvent(new Event('resize'));
    },true);
    target.dataset.gestureHelp='더블클릭: 확대·복귀 / 휠: 커서 중심 확대·축소';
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
  installSvgNavigation(roofPane);installSvgNavigation(stage);
  return true;
};

if (!start()) {
  const observer = new MutationObserver(() => { if (start()) observer.disconnect(); });
  observer.observe(document.documentElement, {childList:true, subtree:true});
  setTimeout(() => observer.disconnect(), 10000);
}
