// Vercel Seoul API: keys stay in server environment variables.
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');if(req.method!=='POST')return res.status(405).json({error:'POST 요청만 지원합니다.'});
 try{
 const input=typeof req.body==='string'?JSON.parse(req.body):req.body;
 // Preview uses the existing read-only production map gateway. Never forward credentials or write requests.
 if(process.env.VERCEL_ENV==='preview'){
  if(!input||!['address','data','buildings','tiles'].includes(input.service))return res.status(400).json({error:'지원하지 않는 조회입니다.'});
  const fields={address:['address','crs','type'],data:['pnu','geomFilter'],buildings:['bounds'],tiles:['layer','z','tiles']}[input.service];
  const payload={service:input.service};for(const field of fields)if(input[field]!==undefined)payload[field]=input[field];
  const upstream=await fetch('https://energy-ai-design.vercel.app/api/design-map',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(22000)});
  const data=await upstream.json();
  if(!upstream.ok)return res.status(upstream.status).json({error:typeof data.error==='string'?data.error:'운영 지도 조회 오류'});
  if(!data||!data.response)return res.status(502).json({error:'운영 지도 조회 응답 형식 오류'});
  res.setHeader('X-Design-Map-Source','production-readonly-gateway');return res.status(200).json({response:data.response});
 }
 const key=process.env.VWORLD_API_KEY||process.env.VWORLD_BUILDING_KEY;if(!key)throw Error('브이월드 서버 키가 설정되지 않았습니다.');
 const domain=process.env.VWORLD_DOMAIN||'https://energy-ai-land-survey.spry-hill-0665.chatgpt.site';
 async function call(path,params,building=false){const u=new URL('https://api.vworld.kr/req/'+path);u.search=new URLSearchParams({...params,key:building?(process.env.VWORLD_BUILDING_KEY||key):key,domain,format:'json'});const r=await fetch(u,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('브이월드 응답 오류 '+r.status);const d=await r.json();if(d.response?.status==='ERROR')throw Error(d.response.error?.text||d.response.error?.code||'브이월드 조회 실패');return d.response;}
 let response;
 if(input.service==='address'){
 if(typeof input.address!=='string'||!input.address.trim()||input.address.length>120||!['EPSG:4326','EPSG:5179'].includes(input.crs))return res.status(400).json({error:'주소와 좌표계를 확인하세요.'});
 const road=/(?:로|길)\s*\d/.test(input.address),types=input.type&&['ROAD','PARCEL'].includes(input.type.toUpperCase())?[input.type.toUpperCase()]:(road?['ROAD','PARCEL']:['PARCEL','ROAD']);
 const attempts=await Promise.allSettled(types.map(type=>call('address',{service:'address',request:'getcoord',version:'2.0',address:input.address,crs:input.crs,type,refine:'true',simple:'false'})));
 response=attempts.find(r=>r.status==='fulfilled'&&r.value?.status==='OK'&&r.value?.result?.point)?.value;
 if(!response){const error=attempts.find(r=>r.status==='rejected');if(error)throw error.reason;response=attempts.find(r=>r.status==='fulfilled')?.value;}
 }else if(input.service==='data'){
 const params={service:'data',request:'GetFeature',data:'LP_PA_CBND_BUBUN',crs:'EPSG:5179',geometry:'true',attribute:'true',size:'100',page:'1'};
 if(/^\d{19}$/.test(input.pnu||''))params.attrFilter='pnu:=:'+input.pnu;else if(/^POINT\(\d{6,7}(?:\.\d+)? \d{7}(?:\.\d+)?\)$/.test(input.geomFilter||''))params.geomFilter=input.geomFilter;else return res.status(400).json({error:'필지번호 또는 좌표를 확인하세요.'});
 response=await call('data',params);
 }else if(input.service==='buildings'){
 const b=input.bounds;if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite)||b[0]<124||b[2]>132||b[1]<33||b[3]>39||b[2]<=b[0]||b[3]<=b[1]||(b[2]-b[0])*111320*Math.cos((b[1]+b[3])/2*Math.PI/180)*(b[3]-b[1])*110574>2000000)return res.status(400).json({error:'건물 조회 범위를 확인하세요.'});
 response=await call('data',{service:'data',request:'GetFeature',data:'LT_C_SPBD',geomFilter:`BOX(${b.join(',')})`,crs:'EPSG:4326',geometry:'true',attribute:'true',size:'1000',page:'1'},true);
 }else if(input.service==='tiles'){
 const {layer,z}=input;const tiles=Array.isArray(input.tiles)?input.tiles.map(t=>Array.isArray(t)?{x:t[0],y:t[1]}:t):null;if(!['Satellite','Base','Hybrid','gray','midnight'].includes(layer)||!Number.isInteger(z)||z<6||z>19||!Array.isArray(tiles)||tiles.length>30||!tiles.every(t=>Number.isInteger(t.x)&&Number.isInteger(t.y)&&t.x>=0&&t.y>=0&&t.x<2**z&&t.y<2**z))return res.status(400).json({error:'지도 타일 범위를 확인하세요.'});
 response=await Promise.all(tiles.map(async({x,y})=>{const ext=layer==='Satellite'?'jpeg':'png';const r=await fetch(`https://api.vworld.kr/req/wmts/1.0.0/${key}/${layer}/${z}/${y}/${x}.${ext}`,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('항공사진 타일 응답 오류 '+r.status);return {x,y,image:`data:image/${ext};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`};}));
 }else return res.status(400).json({error:'지원하지 않는 조회입니다.'});
 return res.status(200).json({response});
 }catch(e){return res.status(502).json({error:e.message||'조회 서버 연결 실패'});}
}
