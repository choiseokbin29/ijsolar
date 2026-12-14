import {shadowTierPlans} from './shadow-tier-plans.mjs';
import {structurePlan} from './structure-plan.mjs';
export function rankTiers(candidates){return candidates.filter(c=>c.eligible!==false).sort((a,b)=>b.count-a.count||a.height-b.height||a.material-b.material||a.tiers-b.tiers)}
let cacheKey='',cache;
function requestedCandidate(result,tiers){result.candidates=result.candidates.filter(c=>c.tiers<=result.limit);if(Number.isSafeInteger(Number(tiers))&&Number(tiers)>result.limit)result.candidates.push({tiers:Number(tiers),count:0,kw:0,height:0,posts:0,material:0,eligible:false,reasons:['현재 경계·패널 규격으로 가능한 최대 단 수를 초과합니다.']});return result;}
export function tierPlans(surface,options,settings){
 const maxHeight=Number(settings.maxPostHeight||0),maxMaterial=Number(settings.maxMaterialLength||0);if(!Number.isFinite(maxHeight)||maxHeight<0||!Number.isFinite(maxMaterial)||maxMaterial<0)throw Error('높이·부재량 한도는 0 이상의 수치로 입력하세요.');
 if(['shadow-pack-v2','shadow-pack-v3'].includes(settings.layoutAlgorithm)){
  const initial=shadowTierPlans(surface,options,settings);
  if(initial.ranked.length||settings.layoutAlgorithm!=='shadow-pack-v3'||!settings.autoFitRack||settings.autoTiers===false)return requestedCandidate(initial,settings.tiers);
  // Keep azimuth, clearance, shade, tilt and height limits. Try only smaller row sizes / module rotation.
  const requested=Number(settings.panelsPerRack??2),count=Math.max(1,Math.min(8,Number.isFinite(requested)?requested:2)),orientation=settings.moduleOrientation||'portrait';
  const alternatives=[];
  for(const moduleOrientation of [orientation,orientation==='portrait'?'landscape':'portrait'])for(let rows=count;rows>=1;rows--){
   if(rows===requested&&moduleOrientation===orientation)continue;
   const result=shadowTierPlans(surface,options,{...settings,panelsPerRack:rows,moduleOrientation});
   const best=result.ranked[0];if(best?.count>0)alternatives.push({result,best,rows,moduleOrientation});
  }
  alternatives.sort((a,b)=>b.best.count-a.best.count||Number(b.moduleOrientation===orientation)-Number(a.moduleOrientation===orientation)||b.rows-a.rows||a.best.height-b.best.height||a.best.material-b.best.material);
  if(!alternatives.length)return requestedCandidate(initial,settings.tiers);
  const chosen=alternatives[0];const result={...chosen.result,candidates:chosen.result.candidates.slice(),plans:new Map(chosen.result.plans),autoFit:{requestedRows:requested,requestedOrientation:orientation,rows:chosen.rows,moduleOrientation:chosen.moduleOrientation}};
  return requestedCandidate(result,settings.tiers);
 }
 const {tiers,autoTiers,...cfg}=settings,key=JSON.stringify([surface,options,cfg]);if(key===cacheKey)return requestedCandidate(cache,tiers);
 const xs=surface.points.map(p=>p[0]),ys=surface.points.map(p=>p[1]),span=Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)),limit=Math.max(1,Math.min(4000,Math.floor(span/(options.length*Math.cos(cfg.panelTilt*Math.PI/180))))),plans=new Map(),candidates=[];
 for(let n=1;n<=limit;n++){try{const r=structurePlan(surface,options,{...cfg,tiers:n}),s=r.structure,material=[...s.posts,...s.members].reduce((v,m)=>v+Math.hypot(...m.a.map((x,i)=>x-m.b[i])),0);const height=s.posts.length?Math.max(...s.posts.map(p=>Math.hypot(...p.a.map((v,i)=>v-p.b[i])))):0,reasons=[];if(maxHeight&&height>maxHeight+1e-8)reasons.push('기둥 높이 한도 초과');if(maxMaterial&&material>maxMaterial+1e-8)reasons.push('부재 총길이 한도 초과');if(!reasons.length)plans.set(n,r);candidates.push({tiers:n,count:r.panels.length,kw:r.kw,height,posts:s.posts.length,material,eligible:!reasons.length,reasons})}catch(e){candidates.push({tiers:n,count:0,kw:0,height:0,posts:0,material:0,eligible:false,reasons:[e.message]})}}
 const ranked=rankTiers(candidates);cacheKey=key;cache={plans,candidates,ranked,limit};return requestedCandidate(cache,tiers);
}
