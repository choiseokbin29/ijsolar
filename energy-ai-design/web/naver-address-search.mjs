// Naver search is an external search until a geocoding credential is configured.
const form=document.getElementById('search'),input=document.getElementById('query');
if(form&&input){
 const hint=document.createElement('p');hint.className='no-print';hint.style.cssText='font-size:13px;line-height:1.5;margin:8px 0';
 hint.textContent='네이버 검색은 새 창에서 열립니다. 확인한 주소를 입력한 뒤 필지 설계(토지) 또는 건물 설계를 선택하세요.';
 form.after(hint);
 form.addEventListener('submit',event=>{
  if(event.submitter?.id!=='naverAddressSearch')return;
  event.preventDefault();event.stopImmediatePropagation();
  const query=input.value.trim();if(!query){input.reportValidity();return}
  window.open('https://map.naver.com/p/search/'+encodeURIComponent(query),'_blank','noopener,noreferrer');
 },true);
 input.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&!event.isComposing){event.preventDefault();form.requestSubmit(document.getElementById(document.getElementById('pvMode')?.value==='roof'?'buildingAddressSearch':'parcelAddressSearch'))}
 });
}
