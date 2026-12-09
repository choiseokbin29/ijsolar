import { currentProject, restoreProject } from './pv-design.mjs';

const request = new URL(location.href).searchParams.get('taeStation');
const host = window.opener;
const origin = new URLSearchParams(location.search).get('taeOrigin');
const linked = request && host && (origin === 'https://taehaengseo.vercel.app'
  || /^https:\/\/taehaengseo-[a-z0-9-]+-choiseokbins-projects\.vercel\.app$/.test(origin || ''));
if (linked) {
  const form = document.createElement('form');
  form.innerHTML = '<label>발전소명 <input name="plant" maxlength="120" required></label> <button>태행서에 설계 저장</button> <span role="status"></span>';
  document.querySelector('#search').after(form);
  const status = form.querySelector('[role=status]');
  const button = form.querySelector('button');
  let initialized = false, timer;
  button.disabled = true;
  window.addEventListener('message', event => {
    if (event.source !== host || event.origin !== origin || event.data?.request !== request) return;
    const message = event.data;
    if (message.type === 'tae-station-open' && !initialized) {
      try {
        if (message.design) restoreProject(message.design);
        else document.querySelector('#query').focus();
        form.elements.plant.value = message.plant || '';
        initialized = true;
        button.disabled = false;
      } catch (error) { status.textContent = '저장된 설계 복원 실패 · ' + error.message; }
    }
    if (message.type === 'tae-station-result') {
      clearTimeout(timer);
      button.disabled = false;
      status.textContent = message.error || '태행서 저장 완료 · ' + message.id;
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const design = currentProject();
    const address = design.data?.roadAddress || design.data?.parcelAddress || design.fields.query;
    if (!address || !design.data?.features?.length || design.draft?.length
        || (design.fields.pvMode === 'roof' && !design.roofs.some(roof => roof.confirmed && roof.points?.length >= 3))) {
      status.textContent = '주소 조회와 설치영역 지정을 완료하세요.';
      return;
    }
    button.disabled = true;
    status.textContent = '태행서에 저장 중입니다.';
    host.postMessage({ type: 'tae-station-save', request, design, address, plant: form.elements.plant.value.trim() }, origin);
    timer = setTimeout(() => {
      button.disabled = false;
      status.textContent = '태행서 저장 확인을 받지 못했습니다. 태행서 창을 열어 둔 상태에서 다시 시도하세요.';
    }, 6000);
  });
  host.postMessage({ type: 'tae-station-ready', request }, origin);
}

// Keep the existing map and its handlers in the design workbench.
if (linked && document.querySelector('#search')) {
  const lookup = document.querySelector('#lookupPanel');
  const map = document.querySelector('#parcelBaseMap');
  const stage = map?.querySelector('.map-stage');
  if (lookup && stage) {
    document.body.classList.add('station-map-first');
    const tools = document.createElement('div');
    tools.className = 'station-map-tools no-print';
    tools.setAttribute('role', 'group');
    tools.setAttribute('aria-label', '지도에서 설치영역 선택');
    tools.innerHTML = '<button type="button" data-tool="ground">◇ 필지 선택</button><button type="button" data-tool="roof">▤ 건물 선택</button><button type="button" data-tool="draw">✎ 직접 그리기</button>';
    const hint = document.createElement('p');
    hint.className = 'station-map-hint';
    hint.setAttribute('role', 'status');
    stage.before(tools, hint);
    const dock = document.getElementById('placementDock');
    if (dock) stage.after(dock);
    const mode = document.querySelector('#pvMode');
    const search = document.querySelector('#search');
    let selected = mode?.value || 'ground';
    function showMode() {
      for (const button of tools.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.tool === selected));
      hint.textContent = selected === 'draw' ? '지도에서 설치영역 모서리를 찍고 아래에서 확정하세요.'
        : selected === 'roof' ? '지도 또는 건물 목록에서 설치할 건물을 선택하세요.'
          : '조회한 필지 경계를 확인하세요. 여러 필지는 아래 목록에서 선택할 수 있습니다.';
    }
    showMode();
    tools.addEventListener('click', event => {
      const action = event.target.closest('button')?.dataset.tool;
      if (!action) return;
      const id = action === 'ground' ? 'parcelAddressSearch' : action === 'roof' ? 'buildingLookup' : 'manualRoofStart';
      const control = document.getElementById(id);
      if (!control || control.disabled) return;
      selected = action;
      showMode();
      if (action === 'ground') search.requestSubmit(control);
      else control.click();
    });
    window.addEventListener('parcel-plan', () => queueMicrotask(() => {
      selected = mode?.value || 'ground';
      showMode();
    }));
    mode?.addEventListener('change', () => {
      selected = mode.value;
      showMode();
    });
    window.addEventListener('site-roof-picking', event => {
      selected = event.detail ? 'draw' : (mode?.value || 'ground');
      showMode();
    });
    const main = document.querySelector('main');
    const placeWorkbench = () => {
      const workbench = document.getElementById('solarWorkbench');
      if (!workbench || !workbench.contains(map)) return false;
      lookup.after(workbench);
      const extras = document.getElementById('extras');
      if (extras) workbench.after(extras);
      return true;
    };
    if (!placeWorkbench()) {
      const observer = new MutationObserver(() => {
        if (placeWorkbench()) observer.disconnect();
      });
      observer.observe(main, { childList: true, subtree: true });
    }
    const style = document.createElement('style');
    style.textContent = `
      .station-map-first #solarWorkbench:has(#parcelBaseMap[hidden]) {display:none!important}
      .station-map-first .station-map-tools {display:flex;gap:4px;align-items:stretch;margin:3px 0}
      .station-map-first .station-map-tools button {flex:1 1 0;min-width:0;min-height:36px;padding:3px;font-size:clamp(11px,3.2vw,14px);white-space:nowrap}
      .station-map-first .station-map-tools button[aria-pressed=true] {background:#145c4a;color:white}
      .station-map-first .station-map-hint {margin:3px 0;font-size:12px}
      .station-map-first #parcelBaseMap .map-stage {margin-top:0}
    `;
    document.head.append(style);
  }
}
