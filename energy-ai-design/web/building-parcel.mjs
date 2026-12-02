export function buildingsOnSelectedParcel(site,features){
  const roadAddress=String(site?.query||site?.roadAddress||'').trim().replace(/[’'−–]/g,'-').replace(/\s*[-]\s*/g,'-').replace(/\s+/g,' ');
  const roadMatch=roadAddress.match(/(?:^|\s)([\p{Script=Hangul}0-9·.]+(?:로|길))\s*(\d+(?:-\d+)?)$/u);
  if(roadMatch){
    const [,road,number]=roadMatch;
    return features.filter(f=>String(f.properties?.rd_nm||'').trim()===road&&String(f.properties?.buld_no||'').trim().replace(/\s*[-]\s*/g,'-')===number);
  }
  const pnus=new Set((site?.features||[]).map(f=>String(f.pnu||f.properties?.pnu||'')).filter(p=>/^\d{19}$/.test(p)));
  if(!pnus.size)return [];
  return features.filter(f=>pnus.has(String(f.properties?.bd_mgt_sn||'').slice(0,19)));
}

// Keep strict address matches separate from geometric overlap candidates.
const polygons=g=>g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:[];
const ringEdges=ring=>ring.map((p,i)=>[p,ring[(i+1)%ring.length]]).filter(([a,b])=>a[0]!==b[0]||a[1]!==b[1]);
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function strictInside(point,polygon){
 let inside=false;
 for(const ring of polygon)for(const [a,b] of ringEdges(ring)){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
  if(Math.abs(cross(a,b,point))<=1e-6*d&&point[0]>=Math.min(a[0],b[0])-1e-6&&point[0]<=Math.max(a[0],b[0])+1e-6&&point[1]>=Math.min(a[1],b[1])-1e-6&&point[1]<=Math.max(a[1],b[1])+1e-6)return false;
  if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<a[0]+(point[1]-a[1])*dx/dy)inside=!inside;
 }
 return inside;
}
function interiorProbe(poly){
 const ys=[...new Set(poly.flat().map(p=>p[1]))].sort((a,b)=>a-b);
 for(let i=1;i<ys.length;i++){const y=(ys[i-1]+ys[i])/2,xs=[];for(const ring of poly)for(const [a,b] of ringEdges(ring))if((a[1]>y)!==(b[1]>y))xs.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));xs.sort((a,b)=>a-b);for(let j=1;j<xs.length;j+=2)if(xs[j]-xs[j-1]>1e-6)return [(xs[j]+xs[j-1])/2,y];}
 return null;
}
function overlaps(a,b){
 if(!a?.length||!b?.length)return false;
 if(a[0].some(p=>strictInside(p,b))||b[0].some(p=>strictInside(p,a)))return true;
 for(const ring of a)for(const [p,q] of ringEdges(ring))for(const other of b)for(const [r,s] of ringEdges(other))if(cross(p,q,r)*cross(p,q,s)<-1e-10&&cross(r,s,p)*cross(r,s,q)<-1e-10)return true;
 const ap=interiorProbe(a),bp=interiorProbe(b);
 return !!(ap&&strictInside(ap,b)||bp&&strictInside(bp,a));
}
export function buildingLookupDiagnostics(site,features){
 const exact=buildingsOnSelectedParcel(site,features),set=new Set(exact);
 const roadParcel=(site?.features||[]).length>0&&(site.features||[]).every(f=>f.landCategory==='도'||/\s도$/.test(String(f.properties?.jibun||'')));
 const parcels=(site?.features||[]).flatMap(f=>polygons(f.geometry));
 const spatial=features.filter(f=>!set.has(f)&&polygons(f.geometry).some(p=>parcels.some(q=>overlaps(p,q))));
 return {roadParcel,returned:features.length,exact:exact.length,spatial:spatial.length,rejected:features.length-exact.length-spatial.length,features:[...exact.map(f=>({...f,lookupMatch:'exact'})),...(!exact.length&&!roadParcel?spatial.map(f=>({...f,lookupMatch:'spatial-unverified'})):[])]};
}
