// 2D model space in millimetres. Full XYZ remains in the companion exchange JSON.
export function cadExchangeDxf(x){
 if(x?.schema!=='energy-cad-exchange/1'||x.units!=='mm')throw Error('CAD 전달 자료 형식 오류');
 const out=[],pair=(a,b)=>out.push(String(a),String(b)),text=s=>String(s).replace(/[\r\n]/g,' '),num=n=>{if(!Number.isFinite(n))throw Error('DXF 좌표 오류');return Number(n.toFixed(6));};
 pair(0,'SECTION');pair(2,'HEADER');pair(9,'$ACADVER');pair(1,'AC1015');pair(9,'$INSUNITS');pair(70,4);pair(9,'$MEASUREMENT');pair(70,1);pair(0,'ENDSEC');
 pair(0,'SECTION');pair(2,'TABLES');pair(0,'TABLE');pair(2,'LAYER');pair(70,x.layers.length);
 const colors=[3,5,8,30,4,6];x.layers.forEach((name,i)=>{pair(0,'LAYER');pair(2,name);pair(70,0);pair(62,colors[i]||7);pair(6,'CONTINUOUS');});pair(0,'ENDTAB');
 pair(0,'TABLE');pair(2,'APPID');pair(70,1);pair(0,'APPID');pair(2,'ENERGYAI');pair(70,0);pair(0,'ENDTAB');pair(0,'ENDSEC');
 pair(0,'SECTION');pair(2,'ENTITIES');let handle=256;
 for(const e of x.entities){
  pair(0,e.type==='line'?'LINE':'LWPOLYLINE');pair(5,(handle++).toString(16).toUpperCase());pair(100,'AcDbEntity');pair(8,e.layer);
  if(e.type==='line'){pair(100,'AcDbLine');for(const [p,base]of [[e.a_mm,10],[e.b_mm,11]]){pair(base,num(p[0]));pair(base+10,num(p[1]));pair(base+20,0);}}
  else {pair(100,'AcDbPolyline');pair(90,e.points_mm.length);pair(70,1);for(const p of e.points_mm){pair(10,num(p[0]));pair(20,num(p[1]));}}
  pair(1001,'ENERGYAI');pair(1000,text(e.id));pair(1070,e.zone);
 }
 pair(0,'ENDSEC');pair(0,'EOF');return out.join('\n')+'\n';
}
