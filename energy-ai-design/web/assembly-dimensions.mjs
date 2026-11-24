export function assemblyDimensions({node,row,stage,surface=0,stoneWidth=.4,stoneHeight=.3,columnSize=60,panelWidth=1.303,panelLength=2.384,tilt=15,mountOffsets=[]}){
 if(!node||!row)return [];
 const {x,y,z}=node,b=surface+stoneHeight,t=b+z,w=columnSize/1000,height=z-(y-row.y)*Math.tan(tilt*Math.PI/180);
 const mm=value=>Math.round(value*1000).toLocaleString('ko-KR')+' mm';
 const dim=(a,b,label)=>({a,b,label});
 if(stage===0)return [dim([x-stoneWidth/2,y-stoneWidth/2,surface],[x+stoneWidth/2,y-stoneWidth/2,surface],mm(stoneWidth)),dim([x+stoneWidth/2,y+stoneWidth/2,surface],[x+stoneWidth/2,y+stoneWidth/2,surface+stoneHeight],mm(stoneHeight))];
 if(stage===1)return [dim([x,y,b+.02],[x,y,t],mm(z-.02)),dim([x-w/2,y,t],[x+w/2,y,t],columnSize+' × '+columnSize+' mm')];
 if(stage===2)return [dim([x-(w+.1)/2,y,t],[x+(w+.1)/2,y,t],mm(w+.1)),dim([x,y,t],[x,y,t+.04],'40 mm')];
 if(stage===3)return [dim([row.x,row.y,b+height],[row.x+row.w,row.y,b+height],mm(row.w)),dim([row.x,row.y,b+height],[row.x,row.y+row.h,b+height+row.h*Math.tan(tilt*Math.PI/180)],mm(row.h/Math.cos(tilt*Math.PI/180))+' · '+tilt+'°')];
 const p=row.panels[0],low=b+(p.y-row.y)*Math.tan(tilt*Math.PI/180)+height+.12;
 if(stage===4)return [dim([p.x,p.y,low],[p.x+p.w,p.y,low],mm(panelWidth)),dim([p.x,p.y,low],[p.x,p.y+p.h,low+p.h*Math.tan(tilt*Math.PI/180)],mm(panelLength))];
 return mountOffsets.map(v=>dim([p.x,p.y,low],[p.x,p.y+v*Math.cos(tilt*Math.PI/180),low+v*Math.sin(tilt*Math.PI/180)],'단부 '+mm(v)));
}
