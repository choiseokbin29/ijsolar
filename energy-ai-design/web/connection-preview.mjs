import {buildConnections} from './connections.mjs';
import {descriptorFaces} from './member-solids.mjs';
export function connectionPreviewParts(r){return buildConnections(r).joints.flatMap(j=>j.parts.filter(p=>!['post','base','rail','panel-frame','sleeve'].includes(p.kind)).map(p=>({id:p.id,joint:j.id,kind:p.kind,faces:descriptorFaces(p)})));}
