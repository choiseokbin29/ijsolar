// Vercel Seoul API: keys stay in server environment variables.
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');if(req.method!=='POST')return res.status(405).json({error:'POST 요청만 지원합니다.'});
 try{
 const input=typeof req.body==='string'?JSON.parse(req.body):req.body;
 const key=process.env.VWORLD_API_KEY||process.env.VWORLD_BUILDING_KEY;if(!key)throw Error('브이월드 서버 키가 설정되지 않았습니다.');
 const domain=process.env.VWORLD_DOMAIN||'https://energy-ai-land-survey.spry-hill-0665.chatgpt.site';
 async function call(path,params,building=false){
  const u=new URL('https://api.vworld.kr/req/'+path);
  u.search=new URLSearchParams({...params,key:building?(process.env.VWORLD_BUILDING_KEY||key):key,domain,format:'json'});
  for(let attempt=0;attempt<3;attempt++){
   let r;
   try{r=await fetch(u,{signal:AbortSignal.timeout(7000)});}catch{
    if(attempt===2)throw Error('브이월드 서버 연결이 지연되고 있습니다. 잠시 후 다시 검색하세요.');
    await new Promise(resolve=>setTimeout(resolve,300*(attempt+1)));
    continue;
   }
   if(r.ok){
    const d=await r.json();
    if(d.response?.status==='ERROR')throw Error(d.response.error?.text||d.response.error?.code||'브이월드 조회 실패');
    return d.response;
   }
   if(![502,503,504].includes(r.status)||attempt===2)throw Error(r.status===502||r.status===503||r.status===504?'브이월드 서버가 일시적으로 응답하지 않습니다. 잠시 후 다시 검색하세요.':'브이월드 응답 오류 '+r.status);
   await new Promise(resolve=>setTimeout(resolve,300*(attempt+1)));
  }
 }
 let response;
 if(input.service==='address'){
 if(typeof input.address!=='string'||!input.address.trim()||input.address.length>120||!['EPSG:4326','EPSG:5179'].includes(input.crs))return res.status(400).json({error:'주소와 좌표계를 확인하세요.'});
 const road=/(?:로|길)\s*\d/.test(input.address),types=input.type&&['ROAD','PARCEL'].includes(input.type.toUpperCase())?[input.type.toUpperCase()]:(road?['ROAD','PARCEL']:['PARCEL','ROAD']);
 for(const type of types){
  response=await call('address',{service:'address',request:'getcoord',version:'2.0',address:input.address,crs:input.crs,type,refine:'true',simple:'false'});
  if(response?.status==='OK'&&response?.result?.point)break;
 }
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
