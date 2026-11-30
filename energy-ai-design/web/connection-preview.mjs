import {zonePoint} from './mixed-design.mjs';
import {buildConnections} from './connections.mjs';
import {descriptorFaces} from './member-solids.mjs';
export function connectionPreviewParts(r){if(r.mixed)return (r.zonePlans||[]).flatMap((z,i)=>connectionPreviewParts(z).map(p=>({...p,id:"Z"+(i+1)+"-"+p.id,joint:"Z"+(i+1)+"-"+p.joint,faces:p.faces.map(f=>f.map(q=>zonePoint(z,r.structure.frame.origin,q)))})));return buildConnections(r).joints.flatMap(j=>j.parts.filter(p=>!['post','base','rail','panel-frame','sleeve'].includes(p.kind)).map(p=>({id:p.id,joint:j.id,kind:p.kind,faces:descriptorFaces(p)})));}
// Mounting outlines are exported on their own CAD layers; hole cuts stay in selected-joint STEP.
export function mountingOutlineSegments(r){
 if(r.structure?.cfg.showConnections===false)return [];
 if(r.mixed)return (r.zonePlans||[]).flatMap(z=>mountingOutlineSegments(z).map(e=>({...e,a:zonePoint(z,r.structure.frame.origin,e.a),b:zonePoint(z,r.structure.frame.origin,e.b)})));
 const edges=new Map();
 for(const j of buildConnections(r).joints)for(const p of j.parts)if(['end-clamp','mid-clamp','angle-bracket'].includes(p.kind))for(const face of descriptorFaces(p))for(let i=0;i<face.length;i++){
  const a=face[i],b=face[(i+1)%face.length],key=[a.map(x=>x.toFixed(7)).join(','),b.map(x=>x.toFixed(7)).join(',')].sort().join('|');if(!edges.has(key))edges.set(key,{a,b,layer:p.kind.replaceAll('-','_').toUpperCase()});
 }
 return [...edges.values()];
}
