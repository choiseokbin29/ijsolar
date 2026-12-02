import {buildConnections} from './connections.mjs';
import {designRevision} from './design-state.mjs';
// UI consumers read this model only. Export/calculation APIs remain independent.
// Keep only the active revision; never reuse a model for a stale snapshot.
let cachedRevision=null,cachedModel=null;
export function currentConnections(snapshot){
 const revision=designRevision();
 if(!snapshot||snapshot.designRevision!==revision)return buildConnections(snapshot);
 if(cachedRevision!==revision){const model=buildConnections(snapshot);cachedModel=model;cachedRevision=revision;}
 return cachedModel;
}
