function studio(){const root=document.getElementById('structurePlanner');if(!root||root.dataset.studio)return;root.dataset.studio='true';const side=document.createElement('aside'),stage=document.createElement('div');side.className='studio-properties';stage.className='studio-stage';side.setAttribute('aria-label','구조물 설정과 편집 도구');stage.setAttribute('aria-label','설계 도면과 물량');const scene=document.getElementById('structureScene'),table=document.getElementById('structureTable'),actions=root.querySelector('.struct-actions:has([data-view])');for(const child of [...root.children]){if(child.tagName==='STYLE')continue;if(child===scene||child===table||child===actions||child.id==='structureMessage')stage.append(child);else side.append(child)}root.append(side,stage);
const nav=document.createElement('nav');nav.className='studio-nav';nav.setAttribute('aria-label','설계 작업 이동');for(const [label,id]of [['1 주소 검색','search'],['2 지도·배치','parcelBaseMap'],['3 지붕·장애물','roofSurfaceDesign'],['4 구조물','structurePlanner'],['제품 규격','productLibrary'],['5 출력','customerProposalMake']]){const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=()=>{let target=document.getElementById(id);if(id==='productLibrary'){const details=document.getElementById('productFormPanel');if(details)details.open=true;}if(target?.hidden)target=document.getElementById('parcelBaseMap');for(let p=target;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;target?.scrollIntoView({block:'start',behavior:'smooth'});};nav.append(button)}document.querySelector('main').prepend(nav);
const desktop=matchMedia('(min-width:1100px)');const apply=()=>{if(desktop.matches)for(const id of ['layoutMore','designSettings']){const details=document.getElementById(id);if(details)details.open=true}};desktop.addEventListener('change',apply);apply();}
const style=document.createElement('style');style.textContent=`
.studio-nav{display:flex;gap:8px;flex-wrap:wrap;background:#123e35;padding:10px;border-radius:8px;margin-bottom:14px}.studio-nav button{width:auto!important;min-height:40px;background:#fff;color:#123e35}
.studio-properties,.studio-stage{min-width:0}
@media screen and (min-width:1100px){
body main{max-width:1920px!important;padding:20px 24px!important}
#structurePlanner{display:grid!important;grid-template-columns:minmax(330px,390px) minmax(0,1fr);gap:12px;padding:12px;align-items:start;scroll-margin-top:12px}
#structurePlanner>.studio-properties{background:#f4f7f6;border:1px solid #c8d9d1;border-radius:8px;max-height:85vh;overflow:auto;padding:8px}
#structurePlanner>.studio-stage{position:sticky;top:12px}
#structurePlanner #structureScene{height:clamp(450px,65vh,900px)!important;margin:0;background:#f7faf9}
#structurePlanner .struct-fields{gap:8px;padding:8px 0}
#structurePlanner label{flex-basis:145px}
#structurePlanner button{min-height:36px}
#structurePlanner #structureTable{max-height:30vh;overflow:auto}
#parcelBaseMap #baseMapViewport{height:70vh!important;min-height:500px}
#structurePlanner .studio-stage>.struct-actions{position:sticky;top:0;background:white;z-index:5;padding:8px 0}
#structurePlanner .studio-properties details{background:white;margin:8px 0}
}
@media(max-width:1099px){.studio-properties,.studio-stage{width:100%}.studio-stage{margin-top:12px}}
`;document.head.append(style);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',studio,{once:true});else studio();
