import {cadDesignSnapshot} from './design-state.mjs';
// A header link only: no changes to the workbench DOM or styles.
const brand=document.querySelector('.brand>div');
if(brand){const link=document.createElement('a');link.id='openCadCraft';link.href='/cad-workspace.html';link.target='_blank';link.textContent='2D CAD ↗';link.style.cssText='color:inherit;font-size:13px;margin-left:8px';brand.append(link);
link.addEventListener('click',event=>{try{const exchange=cadDesignSnapshot(),key='energy-cad-'+crypto.randomUUID();sessionStorage.setItem(key,JSON.stringify({createdAt:Date.now(),exchange}));event.preventDefault();const child=window.open('/cad-workspace.html#'+key,'energy-cad-editor-'+crypto.randomUUID());if(!child){sessionStorage.removeItem(key);throw Error('새 창이 차단됐습니다. 팝업을 허용하고 다시 눌러 주세요.');}}catch(error){event.preventDefault();alert(error.message);}});}
