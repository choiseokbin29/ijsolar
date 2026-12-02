export function wheelZoomBox(box,anchor,delta,original=box){
 const factor=Math.exp(Math.max(-120,Math.min(120,delta))*.0015),w=Math.max(original[2]/16,Math.min(original[2]*2,box[2]*factor)),ratio=w/box[2];
 return [anchor[0]-(anchor[0]-box[0])*ratio,anchor[1]-(anchor[1]-box[1])*ratio,w,box[3]*ratio];
}
export const workspaceControl=target=>!!target.closest?.('button,input,select,textarea,label,a,summary,[contenteditable="true"],[role="button"]');
export function installSvgNavigation(pane){
 const originals=new WeakMap();let drag=null;
 const svgAt=target=>target.closest?.('svg');
 const box=svg=>{const b=svg.viewBox.baseVal;return [b.x,b.y,b.width,b.height];};
 const point=(svg,event)=>{const matrix=svg.getScreenCTM();if(!matrix)return null;const p=svg.createSVGPoint();p.x=event.clientX;p.y=event.clientY;const q=p.matrixTransform(matrix.inverse());return [q.x,q.y];};
 pane.addEventListener('wheel',event=>{if(workspaceControl(event.target))return;const svg=svgAt(event.target);if(!svg||!svg.viewBox.baseVal.width)return;const at=point(svg,event);if(!at)return;event.preventDefault();event.stopPropagation();const current=box(svg);if(!originals.has(svg))originals.set(svg,current);const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?svg.clientHeight:1);svg.setAttribute('viewBox',wheelZoomBox(current,at,delta,originals.get(svg)).join(' '));},{passive:false,capture:true});
 // The structure scene keeps its existing rotation and touch gestures.
 pane.addEventListener('pointerdown',event=>{if(event.button!==0||workspaceControl(event.target)||event.target.closest?.('#structureScene'))return;const svg=svgAt(event.target);if(!svg)return;const at=point(svg,event);if(!at)return;drag={svg,id:event.pointerId,at,box:box(svg)};svg.setPointerCapture(event.pointerId);event.preventDefault();});
 pane.addEventListener('pointermove',event=>{if(!drag||drag.id!==event.pointerId)return;const q=point(drag.svg,event);if(!q)return;const current=box(drag.svg),dx=q[0]-drag.at[0],dy=q[1]-drag.at[1];drag.svg.setAttribute('viewBox',[current[0]-dx,current[1]-dy,current[2],current[3]].join(' '));});
 const end=event=>{if(drag?.id===event.pointerId)drag=null;};for(const type of ['pointerup','pointercancel','lostpointercapture'])pane.addEventListener(type,end);
 pane.addEventListener('workspace-view-reset',()=>{for(const svg of pane.querySelectorAll('svg'))if(originals.has(svg))svg.setAttribute('viewBox',originals.get(svg).join(' '));});
}
