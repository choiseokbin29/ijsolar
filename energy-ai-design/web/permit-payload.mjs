export function permitPayload(project,layout,{address='',now=new Date().toISOString()}={}){
 if(!project?.data||!layout?.panels?.length)throw Error('주소와 패널 배치를 먼저 확인하세요.');
 const d=project.data,f=project.fields||{},cfg=layout.structure?.cfg||project.structureConfig||{},fields={};
 const put=(key,value)=>{if(value!==undefined&&value!==null&&String(value).trim()!=='')fields[key]=String(value)};
 const positive=(key,value)=>{const n=Number(value);if(value!==''&&value!=null&&Number.isFinite(n)&&n>0)put(key,n)};
 put('address',address||d.parcelAddress||d.roadAddress||d.features?.map(x=>x.address).filter(Boolean).join(' / '));
 put('count',layout.panels.length);
 if(!layout.mixed){positive('width',f.pvWidth);positive('length',f.pvLength);positive('watts',f.pvWatts);const tilt=cfg.panelTilt??f.pvTilt;if(tilt!==''&&tilt!=null&&Number.isFinite(Number(tilt)))put('tilt',tilt)}
 const electrical=cfg.electricalSettings||{};put('module',electrical.moduleModel);put('inverter',electrical.inverterModel);positive('voltage',electrical.vmp);positive('invUnit',electrical.acKw);positive('invCount',electrical.inverters);positive('invOutput',electrical.acVoltage);
 const features=d.features||[],polygons=features.flatMap(x=>x.geometry?.type==='Polygon'?[x.geometry.coordinates]:x.geometry?.type==='MultiPolygon'?x.geometry.coordinates:[]);
 let area=0;for(const polygon of polygons)for(const [i,ring] of polygon.entries()){let a=0;for(let j=0;j<ring.length;j++){const p=ring[j],q=ring[(j+1)%ring.length],o=ring[0];a+=(p[0]-o[0])*(q[1]-o[1])-(q[0]-o[0])*(p[1]-o[1])}area+=(i?-1:1)*Math.abs(a)/2}
 if(d.crs==='EPSG:5179'&&area>0)put('area',Math.round(area*100)/100);
 return {schema_version:'energy-permit-source/1',fields,site:{address:fields.address,areaM2:fields.area?Number(fields.area):undefined,areaBasis:'원본 좌표에서 계산한 도면상 필지 면적 · 공적 장부 면적 아님',boundary:{type:'FeatureCollection',features:structuredClone(features)},crs:d.crs,pnu:features.map(x=>x.pnu).filter(Boolean).join(' / ')},layout:{panelCount:layout.panels.length,tiltDeg:fields.tilt?Number(fields.tilt):fields.tilt==='0'?0:undefined,azimuthDeg:layout.angle??layout.azimuth,orientation:cfg.moduleOrientation,dimensions:layout.measurements},queriedAt:d.retrievedAt,source:d.source,provenance:{source:d.source,queried_at:d.retrievedAt,crs:d.crs,saved_at:now,test_data:!!d.testData,mixed:!!layout.mixed},project:structuredClone(project),design_snapshot:structuredClone(layout)};
}
