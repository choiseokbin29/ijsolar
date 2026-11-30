const form=document.querySelector('#review-form');
const status=document.querySelector('#input-status');
const storageKey='energy-ai-technical-review-ui/1';
let activeReview='tab-structural',activeView='view-drawing';
function updateHeading(){document.querySelector('#site-heading').textContent=form.elements.reviewTitle.value.trim()||'새 기술검토';document.querySelector('#site-address').textContent=form.elements.siteAddress.value.trim()||'공용폴더에서 원본 설계자료를 선택할 예정입니다.';}
function persist(){const fields=Object.fromEntries([...form.elements].filter(e=>e.name).map(e=>[e.name,e.value]));try{sessionStorage.setItem(storageKey,JSON.stringify({schema:storageKey,fields,activeReview,activeView}));status.textContent='현재 탭에 임시 보관했습니다 · 영구 저장 전';}catch{status.textContent='브라우저 임시 보관을 사용할 수 없습니다 · 입력은 현재 화면에만 유지됩니다.';}}
function activate(tab,{focus=false,save=true}={}){const list=tab.closest('[role=tablist]');for(const item of list.querySelectorAll('[role=tab]')){const selected=item===tab;item.setAttribute('aria-selected',String(selected));item.tabIndex=selected?0:-1;document.getElementById(item.getAttribute('aria-controls')).hidden=!selected;}if(list.classList.contains('review-tabs'))activeReview=tab.id;else activeView=tab.id;if(focus)tab.focus();if(save)persist();}
for(const list of document.querySelectorAll('[role=tablist]')){const tabs=[...list.querySelectorAll('[role=tab]')];for(const tab of tabs){tab.addEventListener('click',()=>activate(tab));tab.addEventListener('keydown',event=>{let index=tabs.indexOf(tab);if(event.key==='ArrowRight')index=(index+1)%tabs.length;else if(event.key==='ArrowLeft')index=(index-1+tabs.length)%tabs.length;else if(event.key==='Home')index=0;else if(event.key==='End')index=tabs.length-1;else return;event.preventDefault();activate(tabs[index],{focus:true});});}}
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('input',()=>{updateHeading();persist();});
form.addEventListener('change',persist);
form.addEventListener('reset',()=>{queueMicrotask(()=>{try{sessionStorage.removeItem(storageKey);}catch{}updateHeading();status.textContent='입력을 초기화했습니다 · 원본 설계자료에는 영향이 없습니다.';});});
try{const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null');if(saved?.schema===storageKey&&saved.fields&&typeof saved.fields==='object'){for(const [name,value] of Object.entries(saved.fields)){const field=form.elements.namedItem(name);if(field&&'value' in field&&typeof value==='string')field.value=value;}for(const id of [saved.activeReview,saved.activeView]){const tab=typeof id==='string'?document.getElementById(id):null;if(tab?.matches('[role=tab]'))activate(tab,{save:false});}status.textContent='현재 탭의 임시 입력을 복원했습니다 · 영구 저장 전';}}catch{status.textContent='임시 입력을 복원하지 못했습니다 · 새로 작성할 수 있습니다.';}
updateHeading();
