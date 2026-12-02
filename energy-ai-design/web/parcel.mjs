import { contains } from './grid.mjs';

export async function request(service, params) {
  const response = await fetch('/api/design-map', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({service, ...params}), signal:AbortSignal.timeout(25000)
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(body.error || '브이월드 요청에 실패했습니다.');
  return body.response;
}

const lot = address => String(address || '').match(/(산\s*)?(\d{1,4})(?:-(\d{1,4}))?\s*$/);
function lotCode(match) {
  return (match[1] ? '2' : '1') + match[2].padStart(4, '0') + (match[3] || '').padStart(4, '0');
}

export function directParcelNumber(address) {
  const match = lot(address);
  if (!match) return null;
  const region = address.slice(0, match.index).trim().replace(/\s+/g, '');
  const codes = {'안성시일죽면화곡리':'4155039030','안성시삼죽면진촌리':'4155041027'};
  const district = region.replace(/^(?:경기도|경기)/,'');
  return codes[district] ? codes[district] + lotCode(match) : null;
}

export async function boundaryByNumber(pnu, address) {
  const data = await request('data', {pnu});
  const features = (data?.result?.featureCollection?.features ?? [])
    .filter(({geometry, properties}) =>
      String(properties?.pnu) === pnu && ['Polygon', 'MultiPolygon'].includes(geometry?.type))
    .map(({geometry}) => ({geometry, pnu, address}));
  if (!features.length) return null;
  return {crs:'EPSG:5179', source:'브이월드 연속지적도', retrievedAt:new Date().toISOString(), features};
}

function point(response) {
  const {x, y} = response?.result?.point ?? {};
  if (x == null || y == null || x === '' || y === '') return null;
  const xy = [Number(x), Number(y)];
  return xy.every(Number.isFinite) ? xy : null;
}

export async function locate(query) {
  const requested = lot(query);
  if (!requested) throw Error('읍·면·동과 지번을 포함한 주소를 입력하세요.');
  const params = {request:'getCoord', type:'parcel', address:query, refine:'true', simple:'false'};
  const result = await request('address', {...params, crs:'EPSG:4326'});
  const coordinates = point(result);
  const address = result?.refined?.text || query;
  const resolved = lot(address);
  if (!coordinates || !resolved || lotCode(resolved) !== lotCode(requested)) {
    throw Error('입력한 지번을 찾지 못했습니다. 시·군과 읍·면·동을 포함해 확인하세요.');
  }
  return {address, coordinates, query, code:lotCode(requested)};
}

export async function boundary(location) {
  const projected = await request('address', {request:'getCoord', type:'parcel', address:location.address,
    refine:'true', simple:'false', crs:'EPSG:5179'});
  const xy = point(projected);
  if (!xy) return null;
  const data = await request('data', {request:'getFeature', data:'LP_PA_CBND_BUBUN', geometry:'true',
    attribute:'true', size:'30', page:'1', crs:'EPSG:5179', geomFilter:`POINT(${xy.join(' ')})`});
  const matches = (data?.result?.featureCollection?.features ?? []).filter(({geometry, properties}) => {
    const pnu = String(properties?.pnu ?? '');
    if (!/^\d{19}$/.test(pnu) || !pnu.endsWith(location.code)) return false;
    const polygons = geometry?.type === 'Polygon' ? [geometry.coordinates] :
      geometry?.type === 'MultiPolygon' ? geometry.coordinates : [];
    return polygons.some(polygon => contains(polygon, ...xy));
  });
  const pnus = new Set(matches.map(feature => String(feature.properties.pnu)));
  if (pnus.size !== 1) return null;
  return {
    crs:'EPSG:5179', source:'브이월드 연속지적도', retrievedAt:new Date().toISOString(),
    location:{address:location.address, coordinates:location.coordinates},
    features:matches.map(({geometry, properties}) => ({geometry, pnu:String(properties.pnu), address:location.address}))
  };
}

export function normalizeQuery(value) {
  return String(value||'').trim().replace(/[’'−–]/g,'-').replace(/([가-힣]+(?:로|길))(?=\d)/g,'$1 ').replace(/\s*-\s*/g,'-').replace(/\s+/g,' ');
}
export async function resolveSite(value) {
  const query=normalizeQuery(value);
  if(!query)throw Error('도로명주소 또는 지번주소를 입력하세요.');
  const road=/(?:로|길)\s*\d/.test(query);
  const response=await request('address',{address:query,crs:'EPSG:5179'});
  const xy=point(response);
  if(!xy)throw Error('주소를 찾지 못했습니다. 시·군과 도로명 또는 읍·면·동·리와 번호를 함께 입력하세요.');
  if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('site-address-progress',{detail:{query,address:response?.refined?.text||query,coordinates:xy}}));
  const result=await request('data',{geomFilter:`POINT(${xy.join(' ')})`});
  const requested=lot(query);
  const matches=(result?.result?.featureCollection?.features||[]).filter(f=>{
    const g=f.geometry,ps=g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:[];
    const pnu=String(f.properties?.pnu||'');
    return /^\d{19}$/.test(pnu)&&(road||!requested||pnu.endsWith(lotCode(requested)))&&ps.some(p=>contains(p,...xy));
  });
  if(new Set(matches.map(f=>String(f.properties.pnu))).size!==1)throw Error('주소 위치의 필지 경계를 하나로 확인하지 못했습니다. 시·군을 포함한 상세 주소로 다시 조회하세요.');
  const parcelAddress=matches[0].properties.addr||(!road?(response?.refined?.text||query):'');
  const site={crs:'EPSG:5179',source:'브이월드 도로명·지번 주소 조회',retrievedAt:new Date().toISOString(),roadAddress:road?(response?.refined?.text||query):undefined,parcelAddress,query,features:matches.map(f=>({geometry:f.geometry,pnu:String(f.properties.pnu),address:parcelAddress||query}))};
  if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('site-address-resolved',{detail:site}));
  return site;
}
