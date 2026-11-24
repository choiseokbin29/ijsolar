export function makeAssemblyNodes(layout,tilt=15,height=1.5){
 const grouped=new Map();for(const p of layout.panels){const key=p.parcel+':'+p.y.toFixed(5);if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(p);}
 const rows=[],nodes=[];let i=0;
 for(const panels of grouped.values()){
  panels.sort((a,b)=>a.x-b.x);let runs=[];let run=[];
  for(const p of panels){if(run.length&&p.x-run.at(-1).x-run.at(-1).w>.05){runs.push(run);run=[];}run.push(p);}if(run.length)runs.push(run);
  for(const r of runs){const x=r[0].x,y=r[0].y,w=r.at(-1).x+r.at(-1).w-x,h=r[0].h;
   const row={id:i++,x,y,w,h,panels:r};rows.push(row);
   const bays=Math.max(1,Math.ceil(w/3));
   for(let col=0;col<=bays;col++)for(const side of [0,1]){
    const yy=y+(side?h-.15:.15),xx=x+.1+col/bays*Math.max(0,w-.2);
    nodes.push({id:row.id+':'+col+':'+side,row:row.id,col,side,x:xx,y:yy,z:height+(yy-y)*Math.tan(tilt*Math.PI/180)});
   }
  }
 }
 return {rows,nodes};
}
export function mountingValid(first,second,length,confirmed){return confirmed&&Number.isFinite(first)&&Number.isFinite(second)&&first>0&&second>first&&second<length;}
export function supportGeometry(node,{surfaceZ=0,footingWidth=.4,footingHeight=.3,columnSize=60}={}){
 if(![60,100,120].includes(columnSize))throw Error('기둥 규격은 60·100·120mm 중 선택하세요.');
 if(![surfaceZ,footingWidth,footingHeight,node.z].every(Number.isFinite)||footingWidth<=0||footingHeight<=0||node.z<=.02||footingWidth<columnSize/1000)throw Error('기초석·기둥 치수를 확인하세요.');
 const base=surfaceZ+footingHeight;
 return {foundation:{bottom:surfaceZ,top:base,width:footingWidth},plate:{bottom:base,top:base+.02},column:{bottom:base+.02,top:base+node.z,width:columnSize/1000},topBase:{bottom:base+node.z,top:base+node.z+.04}};
}
