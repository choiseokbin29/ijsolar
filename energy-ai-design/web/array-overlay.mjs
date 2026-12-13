// Logical array links only. Layout points are projected map coordinates; electrical center may be local 3D coordinates.
export function arrayOverlay(layout,plan){
 if(!plan||!layout||!Number.isSafeInteger(layout.designRevision)||layout.designRevision!==plan.designRevision)return null;
 if(!Array.isArray(layout.panels)||!Array.isArray(plan.panels)||layout.panels.length!==plan.panels.length)return null;
 const byId=new Map(),seenIndices=new Set();
 for(const row of plan.panels){
  if(!Number.isInteger(row.index)||row.index<0||row.index>=layout.panels.length||seenIndices.has(row.index)||byId.has(row.id)||row.id!=='PV'+String(row.index+1).padStart(4,'0'))return null;
  const p=layout.panels[row.index],corners=p.points||[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]];
  if(!Array.isArray(corners)||corners.length<3||!corners.every(q=>Array.isArray(q)&&q.length>=2&&Number.isFinite(q[0])&&Number.isFinite(q[1])))return null;
  const center=[0,1].map(axis=>corners.reduce((n,q)=>n+q[axis],0)/corners.length);
  byId.set(row.id,{index:row.index,center});seenIndices.add(row.index);
 }
 const colors=['#0072B2','#E69F00','#009E73','#CC79A7','#D55E00','#56B4E9','#F0E442','#9966CC'],assigned=new Set(),strings=[],panelColors={};
 if(!Array.isArray(plan.strings)||!Array.isArray(plan.unassigned))return null;
 for(const s of plan.strings){
  if(s.inverter===null)continue;
  if(!Number.isInteger(s.inverter)||s.inverter<1||!Number.isInteger(s.mppt)||s.mppt<1||!Array.isArray(s.panelIds)||s.series!==s.panelIds.length||!s.series)return null;
  const points=[],color=colors[strings.length%colors.length];
  for(const id of s.panelIds){
   const p=byId.get(id);if(!p||assigned.has(id))return null;
   assigned.add(id);points.push(p.center);panelColors[p.index]=color;
  }
  strings.push({id:s.id,inverter:s.inverter,mppt:s.mppt,color,points});
 }
 const unassigned=[],unknown=new Set();
 for(const id of plan.unassigned){const p=byId.get(id);if(!p||assigned.has(id)||unknown.has(id))return null;unknown.add(id);unassigned.push(p.center);panelColors[p.index]='#d32f2f';}
 if(assigned.size+unknown.size!==byId.size)return null;
 return {designRevision:layout.designRevision,strings,panelColors,unassigned,status:plan.status};
}
