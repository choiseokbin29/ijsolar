import { currentProject, restoreProject } from './pv-design.mjs';

const request = new URL(location.href).searchParams.get('taeStation');
const host = window.opener;
const origin = new URLSearchParams(location.search).get('taeOrigin');
if (request && host && (origin === 'https://taehaengseo.vercel.app'
  || /^https:\/\/taehaengseo-[a-z0-9-]+-choiseokbins-projects\.vercel\.app$/.test(origin || ''))) {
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
