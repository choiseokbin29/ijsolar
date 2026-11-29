import {structureReportViews} from './structure-report-views.mjs';
import {proposalConnections} from './proposal-connections.mjs';
import {assemblyReview,reviewPackage} from './assembly-review.mjs';
import {bundleFiles,makeZip} from './solar-five-models/download-bundle.mjs';
import {publishEnergyResult} from './solar-energy.mjs';
import {publishElectricalResult} from './electrical-plan.mjs';
self.onmessage=async({data:{task,payload:p}})=>{
 const progress=message=>self.postMessage({progress:message});
 try{
  let result;
  if(task==='assembly'||task==='review-package'){
   progress('전체 부재·천공·공구 접근 계산 중…');
   result=task==='assembly'?assemblyReview(p.layout,p.values):reviewPackage(p.layout,p.values);
  }else if(task==='structure-views'){
   result=await structureReportViews(p.layout,progress);
  }else if(task==='connections'){
   result=await proposalConnections(p.layout,progress);
  }else if(task==='bundle'){
   progress('CAD·SKP·물량표 생성 중…');
   await import('./vendor/pdf-lib/pdf-lib.min.js');
   publishEnergyResult(p.energy);publishElectricalResult(p.electrical);
   result=await bundleFiles(p.layout,p.assembly?{assembly:p.assembly}:{});
  }else if(task==='zip'){
   progress('전체 파일 ZIP 묶는 중…');result=await makeZip(p.entries);
  }else throw Error('지원하지 않는 작업입니다.');
  self.postMessage({result});
 }catch(error){self.postMessage({error:error.message||String(error)});}
};
