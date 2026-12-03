import {createCadExchange} from './cad-exchange.mjs';
let revision=0,current=null;
export function publishDesign(layout){revision++;current=structuredClone(layout);current.designRevision=revision;current.updatedAt=new Date().toISOString();return structuredClone(current)}
export function designSnapshot(){return current?structuredClone(current):null}
export function designRevision(){return revision}
export function requireCurrentDesign(layout){if(!current||layout?.designRevision!==revision)throw Error('설계가 변경됐습니다. 현재 설계로 다시 출력하세요.');return designSnapshot()}

// On-demand adapter; publishing and the three work panes remain unchanged.
export function cadDesignSnapshot(){return createCadExchange(designSnapshot());}
