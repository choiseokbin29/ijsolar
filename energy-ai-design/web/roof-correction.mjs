import {simpleRing} from './site-layout.mjs';
const clone=p=>p.map(q=>q.slice());
export function buildingCorrectionKey(feature){return String(feature.properties?.bd_mgt_sn||feature.id||JSON.stringify(feature.geometry.coordinates));}
export function correctedRoof(roof,points){
 if(!Array.isArray(points)||points.length<3||!points.every(p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite))||!simpleRing(points))throw Error('모서리가 겹치거나 교차합니다. 건물 외곽을 순서대로 지정하세요.');
 const original=roof.originalPoints||roof.points,changed=points.length!==original.length||points.some((p,i)=>!original[i]||Math.hypot(p[0]-original[i][0],p[1]-original[i][1])>1e-5);
 return {...roof,points:clone(points),originalPoints:clone(original),type:'flat',ridge:[],ridgeLine:undefined,confirmed:true,corrected:changed,correctionAt:changed?new Date().toISOString():null};
}
export function originalRoof(roof){return correctedRoof(roof,roof.originalPoints||roof.points);}
export function loadRoofCorrection(storage,key,roof){
 try{const saved=JSON.parse(storage.getItem('energy-roof-correction:'+key)||'null');return saved?.points?{...correctedRoof(roof,saved.points),apiKey:key}: {...roof,apiKey:key};}catch{return {...roof,apiKey:key};}
}
export function saveRoofCorrection(storage,roof){
 if(!roof.apiKey)throw Error('건물 식별자가 없습니다. 건물 버튼을 다시 선택하세요.');
 const key='energy-roof-correction:'+roof.apiKey;
 if(roof.corrected)storage.setItem(key,JSON.stringify({points:roof.points,at:roof.correctionAt}));else storage.removeItem(key);
}
